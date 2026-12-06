import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Mic, MicOff, RotateCcw } from "lucide-react";
import { QuiterioAvatar, type QuiterioState } from "@/components/quiterio/QuiterioAvatar";
import { type SpeechTrack } from "@/components/quiterio/avatar-media";
import { ECHO_COOLDOWN_MS, voiceQuestion } from "@/lib/voice-wake";
import { conversarComQuiterio } from "@/lib/quiterio.functions";
import { Button } from "@/components/ui/button";
import { VoiceInputGuard, canUseBrowserFallback } from "@/lib/voice-guard";
import { failedResponse } from "@/lib/assistant-response";
import { microphoneError } from "@/lib/microphone-errors";
import { VoiceTurn } from "@/lib/voice-turn";
import type { WebSource } from "@/lib/search";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Agente Quitério — Biblioteca CECMQ" },
      {
        name: "description",
        content: "Converse por voz ou texto com o Quitério sobre a Biblioteca CECMQ e pesquise assuntos na internet com fontes.",
      },
      { property: "og:title", content: "Agente Quitério — Biblioteca CECMQ" },
      { property: "og:description", content: "Livros, conhecimentos da escola e pesquisas na internet com fontes e voz." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Msg = { role: "user" | "assistant"; content: string; failedQuestion?: string; sources?: WebSource[] };
const SAUDACAO = "Oi! Eu sou o Quitério, o gatinho da biblioteca. Quer uma dica de livro de aventura, ficção ou um clássico?";
const STATUS: Record<QuiterioState, string> = {
  standby: "Descansando",
  listening: "Ouvindo",
  processing: "Pensando",
  speaking: "Falando",
};


function Index() {
  const conversar = useServerFn(conversarComQuiterio);
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", content: SAUDACAO }]);
  const [state, setState] = useState<QuiterioState>("standby");
  const [texto, setTexto] = useState("");
  const [muted] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const micEnabledRef = useRef(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [voiceSource, setVoiceSource] = useState<"fish" | "navegador" | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [speechTrack, setSpeechTrack] = useState<SpeechTrack | null>(null);
  const [srSupported, setSrSupported] = useState(true);
  const [parcial, setParcial] = useState("");

  const msgsRef = useRef(msgs);
  msgsRef.current = msgs;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const busyRef = useRef(false);
  const voiceGuard = useRef(new VoiceInputGuard());
  const mountedRef = useRef(true);
  const recRef = useRef<any>(null);
  const voiceTurnRef = useRef<VoiceTurn | null>(null);
  const resumeMicRef = useRef<(() => void) | null>(null);
  const micTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const speechRequestRef = useRef<AbortController | null>(null);
  const finishSpeechRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const w = window as any;
    setSrSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  const prepararAudio = useCallback(() => {
    if (!ctxRef.current) {
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      const ctx = new AudioContext();
      const src = ctx.createMediaElementSource(audio);
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      an.smoothingTimeConstant = 0.25;
      src.connect(an);
      an.connect(ctx.destination);
      ctxRef.current = ctx;
      analyserRef.current = an;
    }
    return ctxRef.current.resume();
  }, []);

  const falarNavegador = (t: string) =>
    new Promise<void>((resolve) => {
      if (!("speechSynthesis" in window)) return resolve();
      const u = new SpeechSynthesisUtterance(t);
      u.lang = "pt-BR";
      u.pitch = 1.15;
      const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("pt"));
      if (v) u.voice = v;
      finishSpeechRef.current = resolve;
      u.onstart = () => {
        setState("speaking");
        voiceGuard.current.markSpoken(t, Date.now());
        window.__lovableEvents?.track?.("project.response_spoken", { voice_source: "browser" });
      };
      u.onend = () => { finishSpeechRef.current = null; resolve(); };
      u.onerror = () => { finishSpeechRef.current = null; resolve(); };
      setVoiceSource("navegador");
      setAnalyser(null);
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    });

  const falar = useCallback(async (t: string) => {
    if (mutedRef.current) return;
    const controller = new AbortController();
    speechRequestRef.current = controller;
    let playbackStarted = false;
    setAnalyser(null);
    setSpeechTrack(null);
    try {
      await prepararAudio();
      const audio = audioRef.current;
      if (!audio || controller.signal.aborted || mutedRef.current) return;
      controller.signal.addEventListener("abort", () => audio.pause());
      audio.src = `/api/tts?text=${encodeURIComponent(t)}`;
      await new Promise<void>((resolve, reject) => {
        let tracked = false;
        finishSpeechRef.current = resolve;
        audio.onplaying = () => {
          if (controller.signal.aborted || mutedRef.current) { audio.pause(); resolve(); return; }
          playbackStarted = true;
          voiceGuard.current.markSpoken(t, Date.now());
          setAnalyser(analyserRef.current);
          setVoiceSource("fish");
          setState("speaking");
          if (!tracked) {
            tracked = true;
            window.__lovableEvents?.track?.("project.response_spoken", { voice_source: "fish" });
          }
        };
        audio.onended = () => resolve();
        audio.onerror = () => reject(new Error("audio"));
        audio.play().catch(reject);
      });
    } catch {
      const audio = audioRef.current;
      if (audio) { audio.pause(); audio.onplaying = null; audio.onended = null; audio.onerror = null; }
      if (canUseBrowserFallback(controller.signal.aborted, mutedRef.current, playbackStarted)) await falarNavegador(t);
    } finally {
      const audio = audioRef.current;
      if (audio) { audio.onplaying = null; audio.onended = null; audio.onerror = null; }
      finishSpeechRef.current = null;
      if (speechRequestRef.current === controller) speechRequestRef.current = null;
      setAnalyser(null);
      setSpeechTrack(null);
    }
  }, [prepararAudio]);

  const enviar = useCallback(
    async (pergunta: string, origem: "text" | "voice" | "suggestion" = "text") => {
      const q = pergunta.trim();
      if (!q || busyRef.current || !mountedRef.current) return;
      if (origem === "voice" && !voiceGuard.current.acceptQuestion(q, Date.now())) return;
      window.__lovableEvents?.track?.("project.question_sent", { input_method: origem });
      // Unlock audio during the user's gesture, before waiting for the answer.
      if (!mutedRef.current) void prepararAudio().catch(() => {});
      busyRef.current = true;
      voiceGuard.current.startTurn();
      if (micTimerRef.current) clearTimeout(micTimerRef.current);
      voiceTurnRef.current?.cancel();
      const recognition = recRef.current;
      recRef.current = null;
      recognition?.abort();
      const previous = msgsRef.current.filter((m) => !m.failedQuestion);
      const last = previous.at(-1);
      const novo: Msg[] = last?.role === "user" && last.content === q
        ? previous : [...previous, { role: "user", content: q }];
      msgsRef.current = novo;
      setMsgs(novo);
      setTexto("");
      setParcial("");
      setState("processing");
      try {
        const result = await conversar({ data: { messages: novo.slice(-12).map(({ role, content }) => ({ role, content })) } });
        if (!mountedRef.current) return;
        const answer: Msg = result.status === "error"
          ? { role: "assistant", content: result.reply, failedQuestion: q }
          : { role: "assistant", content: result.reply, sources: result.sources ?? [] };
        msgsRef.current = [...novo, answer];
        setMsgs(msgsRef.current);
        if (result.status === "error") setTexto(q);
        else await falar(result.reply);
      } catch {
        if (mountedRef.current) {
          const result = failedResponse("network_error");
          msgsRef.current = [...novo, { role: "assistant", content: result.reply, failedQuestion: q }];
          setMsgs(msgsRef.current);
          setTexto(q);
        }
      } finally {
        voiceGuard.current.endTurn(Date.now());
        busyRef.current = false;
        if (mountedRef.current) {
          setState("standby");
          if (micEnabledRef.current) micTimerRef.current = setTimeout(() => resumeMicRef.current?.(), ECHO_COOLDOWN_MS);
        }
      }
    },
    [conversar, falar, prepararAudio],
  );

  const enviarRef = useRef(enviar);
  enviarRef.current = enviar;

  useEffect(() => {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) return;
    let disposed = false;
    const start = () => {
      if (disposed || !micEnabledRef.current || busyRef.current || recRef.current || document.hidden) return;
      if (!voiceGuard.current.canListen(Date.now())) {
        if (micTimerRef.current) clearTimeout(micTimerRef.current);
        micTimerRef.current = setTimeout(start, voiceGuard.current.waitMs(Date.now()));
        return;
      }
      const rec = new SR();
      rec.lang = "pt-BR";
      rec.continuous = false;
      rec.interimResults = true;
      recRef.current = rec;
      const turn = new VoiceTurn((text) => {
        if (disposed || !micEnabledRef.current || busyRef.current || recRef.current !== rec || !voiceGuard.current.canListen(Date.now())) return;
        setParcial("");
        if (voiceGuard.current.isEcho(text, Date.now())) return;
        const question = voiceQuestion(text);
        if (question) void enviarRef.current(question, "voice");
      });
      voiceTurnRef.current = turn;
      rec.onresult = (ev: any) => {
        if (disposed || !micEnabledRef.current || busyRef.current || recRef.current !== rec || !voiceGuard.current.canListen(Date.now())) return;
        const parts: string[] = [];
        let final = true;
        for (let i = 0; i < ev.results.length; i++) {
          const result = ev.results[i];
          parts.push(result[0]?.transcript ?? "");
          if (!result.isFinal) final = false;
        }
        const text = parts.join(" ").trim();
        setParcial(text);
        turn.update(text, final);
      };
      rec.onstart = () => {
        if (recRef.current === rec && !busyRef.current) {
          setMicError(null);
          setState("listening");
        }
      };
      rec.onend = () => {
        if (recRef.current !== rec) return;
        turn.finish();
        if (recRef.current !== rec) return;
        recRef.current = null;
        setParcial("");
        if (!disposed && micEnabledRef.current && !busyRef.current) {
          setState("standby");
          micTimerRef.current = setTimeout(start, ECHO_COOLDOWN_MS);
        }
      };
      rec.onerror = (e: any) => {
        if (recRef.current !== rec || disposed) return;
        const message = microphoneError(e.error);
        if (message) {
          if (micTimerRef.current) clearTimeout(micTimerRef.current);
          turn.cancel();
          micEnabledRef.current = false;
          setMicEnabled(false);
          setParcial("");
          recRef.current = null;
          rec.abort();
          setState("standby");
          setMicError(message);
        }
      };
      try {
        rec.start();
      } catch {
        turn.cancel();
        micEnabledRef.current = false;
        setMicEnabled(false);
        recRef.current = null;
        setState("standby");
        setMicError("Não foi possível ativar o microfone neste navegador.");
      }
    };
    const visibility = () => {
      if (document.hidden) {
        if (micTimerRef.current) clearTimeout(micTimerRef.current);
        voiceTurnRef.current?.cancel();
        setParcial("");
        const rec = recRef.current;
        recRef.current = null;
        rec?.abort();
        if (!busyRef.current) setState("standby");
      } else start();
    };
    resumeMicRef.current = start;
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true;
      voiceTurnRef.current?.cancel();
      resumeMicRef.current = null;
      if (micTimerRef.current) clearTimeout(micTimerRef.current);
      document.removeEventListener("visibilitychange", visibility);
      const rec = recRef.current;
      recRef.current = null;
      rec?.abort();
    };
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
    mountedRef.current = false;
    voiceTurnRef.current?.cancel();
    if (micTimerRef.current) clearTimeout(micTimerRef.current);
    recRef.current?.stop();
    speechRequestRef.current?.abort();
    audioRef.current?.pause();
    finishSpeechRef.current?.();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    void ctxRef.current?.close();
    };
  }, []);

  const busy = state === "processing" || state === "speaking";
  const alternarMicrofone = () => {
    micEnabledRef.current = !micEnabledRef.current;
    setMicEnabled(micEnabledRef.current);
    if (micEnabledRef.current) {
      setMicError(null);
      void prepararAudio().catch(() => {});
      resumeMicRef.current?.();
    } else {
      if (micTimerRef.current) clearTimeout(micTimerRef.current);
      voiceTurnRef.current?.cancel();
      setParcial("");
      const rec = recRef.current;
      recRef.current = null;
      rec?.abort();
      if (!busyRef.current) setState("standby");
    }
  };

  return (
    <main className="neon-grid min-h-dvh overflow-x-hidden bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-4 sm:px-6 sm:py-8">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <p className="truncate text-[11px] uppercase text-primary">Biblioteca CECMQ</p>
            <h1 className="neon-text truncate font-display text-2xl font-semibold sm:text-4xl">Agente Quitério</h1>
          </div>
          <span className="neon-chip inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold">
            <span className={`h-2 w-2 rounded-full ${state === "standby" ? "bg-muted-foreground" : "animate-pulse bg-primary"}`} />
            {STATUS[state]}
          </span>
        </header>

        <div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8">
          <section className="flex min-w-0 flex-col items-center gap-4">
            <div className="relative p-4 sm:p-6">
              <QuiterioAvatar
                state={state}
                analyser={voiceSource === "fish" ? analyser : null}
                speechTrack={voiceSource === "fish" ? speechTrack : null}
                audioElement={voiceSource === "fish" ? audioRef.current : null}
                className="h-48 w-48 sm:h-64 sm:w-64 md:h-72 md:w-72"
              />
            </div>

          </section>

          <section className="neon-panel flex min-w-0 flex-col self-start rounded-lg">
            {(!srSupported || micError) && (
              <p role="status" className="border-b p-3 text-xs text-destructive sm:p-4">
                {!srSupported ? "Seu navegador não reconhece voz. Use o Chrome ou Edge, ou escreva abaixo." : micError}
              </p>
            )}
            <div className="space-y-3 overflow-hidden p-3 sm:p-4">
              {(() => {
                const lastUser = msgs.map((m) => m.role).lastIndexOf("user");
                return lastUser < 0 ? msgs.slice(-1) : msgs.slice(lastUser);
              })().map((m, i) => (
                <div key={i} className={`flex min-w-0 items-end gap-1 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <p className={`max-w-[88%] break-words rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed sm:text-base ${
                    m.role === "user" ? "rounded-br-sm bg-primary text-primary-foreground" : "neon-bubble rounded-bl-sm text-secondary-foreground"}`}>
                    {m.content}
                  </p>
                  {m.failedQuestion && <Button variant="ghost" size="icon" aria-label="Tentar pergunta novamente" title="Tentar novamente" disabled={busy} onClick={() => void enviar(m.failedQuestion ?? "")}><RotateCcw /></Button>}
                </div>
              ))}
              {msgs.at(-1)?.role === "assistant" && Boolean(msgs.at(-1)?.sources?.length) && (
                <div aria-label="Fontes da pesquisa" className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {msgs.at(-1)?.sources?.map((source) => (
                    <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="max-w-full break-words text-primary underline underline-offset-4">
                      {source.provider}: {source.title}
                    </a>
                  ))}
                </div>
              )}
              {parcial && <p role="status" aria-label="Pergunta por voz" className="text-right text-sm italic text-muted-foreground">{parcial}…</p>}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); void enviar(texto, "text"); }} className="flex min-w-0 gap-2 border-t p-3 sm:p-4">
              <Button variant="outline" size="icon" type="button" onClick={alternarMicrofone} disabled={!srSupported}
                aria-pressed={micEnabled} aria-label={micEnabled ? "Desativar microfone" : "Ativar microfone"}
                title={micEnabled ? "Desativar microfone" : "Ativar microfone"} className="h-11 w-11 shrink-0 rounded-full">
                {micEnabled ? <Mic /> : <MicOff />}
              </Button>
              <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva para o Quitério…" aria-label="Mensagem"
                className="min-w-0 flex-1 rounded-full border bg-input/30 px-4 py-2.5 text-base outline-none focus:ring-2 focus:ring-ring" />
              <Button size="icon" type="submit" disabled={!texto.trim() || busy} aria-label="Enviar" className="neon-send h-11 w-11 shrink-0 rounded-full">
                <Send />
              </Button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
