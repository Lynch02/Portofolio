import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import fallbackCoverOne from "../../assets/images/hero-sky.jpg";
import fallbackCoverTwo from "../../assets/images/hero-mountain.webp";
import "./MusicPlayer.css";

const BAR_COUNT = 22;
const WAVE_COUNT = 34;

function isIOSDevice() {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function buildStaticWave(seedStr) {
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed = Math.imul(seed ^ seedStr.charCodeAt(i), 16777619);
  }
  return Array.from({ length: WAVE_COUNT }, (_, idx) => {
    seed = Math.imul(seed ^ (idx + 17), 16777619);
    const norm = ((seed >>> 0) % 1000) / 1000;
    const envelope = Math.sin(((idx + 1) / (WAVE_COUNT + 1)) * Math.PI);
    return 0.25 + (0.35 + 0.65 * norm) * (0.45 + 0.55 * envelope);
  });
}

function extractAccentColor(imgEl) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(imgEl, 0, 0, 16, 16);
    const { data } = ctx.getImageData(0, 0, 16, 16);

    let bestScore = -1;
    let bestRgb = [76, 132, 255];

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const sat = max > 0 ? (max - min) / max : 0;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (lum < 0.15 || lum > 0.92) continue;
      const score = sat * 1.6 + (1 - Math.abs(lum - 0.55));
      if (score > bestScore) {
        bestScore = score;
        bestRgb = [r, g, b];
      }
    }

    return bestRgb.join(", ");
  } catch {
    return null;
  }
}

export function MusicPlayer({
  currentTrack: currentTrackProp,
  queue = [],
  currentIndex: currentIndexProp = 0,
  autoPlay = false,
  className = "",
  onHide,
  onPlayingChange,
}) {
  const tracks = useMemo(() => {
    if (queue.length > 0) return queue;
    return currentTrackProp ? [currentTrackProp] : [];
  }, [queue, currentTrackProp]);

  const [trackIndex, setTrackIndex] = useState(currentIndexProp);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(tracks[currentIndexProp]?.duration ?? 0);
  const [isMuted, setIsMuted] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [accentRgb, setAccentRgb] = useState("76, 132, 255");
  const [artworkSrc, setArtworkSrc] = useState("");
  const [useSynthFallback, setUseSynthFallback] = useState(false);

  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const mediaSourceRef = useRef(null);
  const synthTimerRef = useRef(null);
  const synthGainRef = useRef(null);
  const barElsRef = useRef([]);
  const waveRef = useRef(null);
  const rafRef = useRef(0);
  const synthStartRef = useRef(0);
  const currentTimeRef = useRef(0);
  const pendingPlayRef = useRef(false);
  const autoPlayDoneRef = useRef(false);
  currentTimeRef.current = currentTime;

  const activeTrack = tracks[trackIndex] || tracks[0] || null;
  const fallbackArt = trackIndex % 2 === 0 ? fallbackCoverOne : fallbackCoverTwo;

  const waveHeights = useMemo(
    () => buildStaticWave(activeTrack?.id || activeTrack?.title || "track"),
    [activeTrack?.id, activeTrack?.title]
  );

  const ensureAudioGraph = useCallback((connectMedia = true) => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;

    if (!analyserRef.current) {
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.78;
      analyser.connect(ctx.destination);
      analyserRef.current = analyser;
    }

    const attachMedia = () => {
      if (
        !connectMedia ||
        isIOSDevice() ||
        !audioRef.current ||
        mediaSourceRef.current ||
        useSynthFallback ||
        ctx.state !== "running"
      ) {
        return;
      }
      try {
        const source = ctx.createMediaElementSource(audioRef.current);
        source.connect(analyserRef.current);
        mediaSourceRef.current = source;
      } catch {
        // MediaElementSource already connected or unavailable
      }
    };

    if (ctx.state === "suspended") {
      ctx
        .resume()
        .then(attachMedia)
        .catch(() => {});
    } else {
      attachMedia();
    }

    return ctx;
  }, [useSynthFallback]);

  const stopSynth = useCallback(() => {
    clearInterval(synthTimerRef.current);
    synthTimerRef.current = null;
    if (synthGainRef.current && audioCtxRef.current) {
      try {
        synthGainRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.04);
      } catch {
        // ignore
      }
    }
  }, []);

  const startSynth = useCallback(() => {
    const ctx = ensureAudioGraph();
    if (!ctx || !analyserRef.current) return;

    stopSynth();
    const masterGain = ctx.createGain();
    masterGain.gain.value = isMuted ? 0 : 0.14;
    masterGain.connect(analyserRef.current);
    synthGainRef.current = masterGain;

    const chords = [
      [220, 261.63, 329.63, 440],
      [196, 246.94, 293.66, 392],
      [174.61, 220, 261.63, 349.23],
      [164.81, 196, 246.94, 329.63],
    ];
    let step = 0;

    const triggerChord = () => {
      const now = ctx.currentTime;
      const notes = chords[step % chords.length];
      step += 1;
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.type = idx === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now);
        noteGain.gain.setValueAtTime(0.001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.22 / notes.length, now + 0.08);
        noteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        osc.connect(noteGain);
        noteGain.connect(masterGain);
        osc.start(now);
        osc.stop(now + 1.0);
      });
    };

    triggerChord();
    synthTimerRef.current = setInterval(triggerChord, 1000);
  }, [ensureAudioGraph, isMuted, stopSynth]);

  const startSynthRef = useRef(startSynth);
  startSynthRef.current = startSynth;

  useEffect(() => {
    setTrackIndex(currentIndexProp);
  }, [currentIndexProp]);

  useEffect(() => {
    onPlayingChange?.(isPlaying);
  }, [isPlaying, onPlayingChange]);

  useEffect(() => {
    if (!activeTrack) return;
    setArtworkSrc(activeTrack.artwork || fallbackArt);
    setCurrentTime(0);
    setDuration(activeTrack.duration ?? 0);
    setUseSynthFallback(false);

    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      const audio = audioRef.current;
      if (audio) {
        audio.load();
        audio
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            setUseSynthFallback(true);
            startSynthRef.current();
            setIsPlaying(true);
          });
      }
    }
  }, [activeTrack, fallbackArt]);

  useEffect(() => {
    if (synthGainRef.current && audioCtxRef.current) {
      synthGainRef.current.gain.setTargetAtTime(
        isMuted ? 0 : 0.14,
        audioCtxRef.current.currentTime,
        0.03
      );
    }
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Synth clock when audio URL isn't available locally
  useEffect(() => {
    if (!useSynthFallback || !isPlaying) return undefined;
    synthStartRef.current = performance.now() - currentTimeRef.current * 1000;
    const totalDur = duration || 200;

    const id = setInterval(() => {
      const elapsed = (performance.now() - synthStartRef.current) / 1000;
      if (elapsed >= totalDur) {
        setTrackIndex((prev) => (prev + 1) % tracks.length);
      } else {
        setCurrentTime(elapsed);
      }
    }, 250);

    return () => clearInterval(id);
  }, [useSynthFallback, isPlaying, duration, tracks.length]);

  // Visualizer bars animation loop reading real AnalyserNode frequency data
  useEffect(() => {
    if (!isPlaying) {
      cancelAnimationFrame(rafRef.current);
      barElsRef.current.forEach((el) => {
        if (el) el.style.transform = "scaleY(0.16)";
      });
      return undefined;
    }

    const analyser = analyserRef.current;
    const bins = analyser ? new Uint8Array(analyser.frequencyBinCount) : null;

    const renderBars = (now) => {
      const activeAnalyser = analyserRef.current;
      const canReadLiveFft = Boolean(
        activeAnalyser && (mediaSourceRef.current || synthTimerRef.current)
      );
      let activeBins = bins;
      if (canReadLiveFft) {
        if (!activeBins || activeBins.length !== activeAnalyser.frequencyBinCount) {
          activeBins = new Uint8Array(activeAnalyser.frequencyBinCount);
        }
        activeAnalyser.getByteFrequencyData(activeBins);
      }

      for (let i = 0; i < BAR_COUNT; i++) {
        const el = barElsRef.current[i];
        if (!el) continue;
        let energy = 0.2;
        if (canReadLiveFft && activeBins && activeBins.length > 0) {
          const binIdx = Math.min(
            activeBins.length - 1,
            Math.floor((i / BAR_COUNT) * activeBins.length)
          );
          energy = 0.16 + (activeBins[binIdx] / 255) * 0.84;
        } else {
          energy =
            0.2 +
            0.55 *
              Math.abs(Math.sin(now * 0.0045 + i * 0.45) * Math.cos(now * 0.0021 + i * 0.27));
        }
        el.style.transform = `scaleY(${energy.toFixed(3)})`;
      }
      rafRef.current = requestAnimationFrame(renderBars);
    };

    rafRef.current = requestAnimationFrame(renderBars);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      stopSynth();
      cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopSynth]);

  const togglePlay = useCallback(async () => {
    if (!activeTrack) return;
    autoPlayDoneRef.current = true;

    if (isPlaying) {
      audioRef.current?.pause();
      stopSynth();
      setIsPlaying(false);
      return;
    }

    if (useSynthFallback) {
      ensureAudioGraph(false);
      startSynth();
      setIsPlaying(true);
      return;
    }

    const audio = audioRef.current;
    if (audio) {
      try {
        const playPromise = audio.play();
        ensureAudioGraph(true);
        await playPromise;
        setIsPlaying(true);
      } catch (error) {
        if (error?.name === "NotAllowedError") {
          setIsPlaying(false);
          return;
        }
        setUseSynthFallback(true);
        ensureAudioGraph(false);
        startSynth();
        setIsPlaying(true);
      }
    }
  }, [activeTrack, ensureAudioGraph, isPlaying, startSynth, stopSynth, useSynthFallback]);

  const selectTrack = useCallback(
    (nextIdx) => {
      const normalized = ((nextIdx % tracks.length) + tracks.length) % tracks.length;
      stopSynth();
      if (isPlaying) {
        ensureAudioGraph(true);
        if (normalized === trackIndex && audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {});
          setCurrentTime(0);
          return;
        }
        pendingPlayRef.current = true;
      }
      setTrackIndex(normalized);
      setCurrentTime(0);
    },
    [ensureAudioGraph, isPlaying, stopSynth, trackIndex, tracks.length]
  );

  useEffect(() => {
    if (!autoPlay || !activeTrack) return undefined;

    let cancelled = false;
    let listenersAttached = false;

    const cleanupListeners = () => {
      if (!listenersAttached) return;
      listenersAttached = false;
      window.removeEventListener("click", unlockOnGesture, true);
      window.removeEventListener("touchend", unlockOnGesture, true);
      window.removeEventListener("keydown", unlockOnGesture, true);
    };

    const unlockOnGesture = (event) => {
      if (cancelled || autoPlayDoneRef.current) {
        cleanupListeners();
        return;
      }
      if (event?.target?.closest?.(".mp-btn-play")) return;

      const audio = audioRef.current;
      if (!audio) return;

      if (!audio.paused) {
        autoPlayDoneRef.current = true;
        ensureAudioGraph(true);
        cleanupListeners();
        return;
      }

      try {
        const playPromise = audio.play();
        ensureAudioGraph(true);
        playPromise
          .then(() => {
            if (cancelled) return;
            autoPlayDoneRef.current = true;
            setIsPlaying(true);
            cleanupListeners();
          })
          .catch((error) => {
            if (cancelled) return;
            if (error?.name !== "NotAllowedError") {
              autoPlayDoneRef.current = true;
              cleanupListeners();
              setUseSynthFallback(true);
              ensureAudioGraph(false);
              startSynthRef.current();
              setIsPlaying(true);
            }
          });
      } catch {
        // Keep listeners attached until a valid user activation succeeds
      }
    };

    const attachUnlockListeners = () => {
      if (listenersAttached || cancelled || autoPlayDoneRef.current) return;
      listenersAttached = true;
      window.addEventListener("click", unlockOnGesture, true);
      window.addEventListener("touchend", unlockOnGesture, true);
      window.addEventListener("keydown", unlockOnGesture, true);
    };

    const audio = audioRef.current;
    if (audio) {
      audio
        .play()
        .then(() => {
          if (cancelled) return;
          autoPlayDoneRef.current = true;
          setIsPlaying(true);
          ensureAudioGraph(true);
        })
        .catch((error) => {
          if (cancelled) return;
          if (error?.name === "NotAllowedError") {
            attachUnlockListeners();
          } else {
            autoPlayDoneRef.current = true;
            setUseSynthFallback(true);
            ensureAudioGraph(false);
            startSynthRef.current();
            setIsPlaying(true);
          }
        });
    }

    return () => {
      cancelled = true;
      cleanupListeners();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay]);

  const handleSeek = (clientX) => {
    const waveEl = waveRef.current;
    const totalDur = duration || activeTrack?.duration || 0;
    if (!waveEl || totalDur <= 0) return;
    const rect = waveEl.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const nextTime = ratio * totalDur;
    setCurrentTime(nextTime);
    if (audioRef.current && !useSynthFallback) {
      audioRef.current.currentTime = nextTime;
    } else if (useSynthFallback) {
      synthStartRef.current = performance.now() - nextTime * 1000;
    }
  };

  if (!activeTrack) return null;

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div
      className={`mp-card ${className}`.trim()}
      style={{ "--mp-accent": accentRgb }}
      role="region"
      aria-label="Music Player"
    >
      <audio
        ref={audioRef}
        src={activeTrack.url}
        preload="auto"
        playsInline
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onTimeUpdate={(e) => {
          if (!useSynthFallback) setCurrentTime(e.currentTarget.currentTime);
        }}
        onEnded={() => selectTrack(trackIndex + 1)}
        onError={() => {
          if (!useSynthFallback) {
            setUseSynthFallback(true);
            if (isPlaying) startSynth();
          }
        }}
      />

      <div className="mp-topbar">
        <span className="mp-badge">
          <span className="mp-badge-dot" aria-hidden="true" />
          Now Playing • {trackIndex + 1}/{tracks.length}
        </span>

        <div className="mp-topbar-actions">
          <button
            type="button"
            className={`mp-icon-pill ${showQueue ? "is-active" : ""}`}
            onClick={() => setShowQueue((prev) => !prev)}
            aria-label="Toggle playlist"
            aria-expanded={showQueue}
          >
            <i className="fa-solid fa-list-ul" aria-hidden="true" />
          </button>

          {onHide && (
            <button
              type="button"
              className="mp-hide-btn"
              onClick={onHide}
              aria-label="Hide music player"
            >
              <span>Hide</span>
              <i className="fa-solid fa-minus" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="mp-header">
        <div className="mp-artwork-wrap">
          <img
            className="mp-artwork"
            src={artworkSrc || fallbackArt}
            alt={`${activeTrack.title} cover`}
            onLoad={(e) => {
              const extracted = extractAccentColor(e.currentTarget);
              if (extracted) setAccentRgb(extracted);
            }}
            onError={() => {
              if (artworkSrc !== fallbackArt) {
                setArtworkSrc(fallbackArt);
              }
            }}
          />
        </div>

        <div className="mp-meta">
          <div className="mp-title">{activeTrack.title}</div>
          <div className="mp-artist">{activeTrack.artist}</div>
          {activeTrack.album && <div className="mp-album">{activeTrack.album}</div>}
        </div>
      </div>

      <div className="mp-bars" aria-hidden="true">
        {Array.from({ length: BAR_COUNT }, (_, idx) => (
          <span
            key={idx}
            className="mp-bar"
            ref={(el) => {
              barElsRef.current[idx] = el;
            }}
          />
        ))}
      </div>

      <div
        className="mp-waveform"
        ref={waveRef}
        role="slider"
        tabIndex={0}
        aria-label="Audio progress"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration || 0)}
        aria-valuenow={Math.round(currentTime)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          handleSeek(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pointerType === "touch") {
            handleSeek(e.clientX);
          }
        }}
        onKeyDown={(e) => {
          const step = e.key === "ArrowRight" ? 5 : e.key === "ArrowLeft" ? -5 : 0;
          if (!step) return;
          e.preventDefault();
          const next = Math.min(duration || 0, Math.max(0, currentTime + step));
          setCurrentTime(next);
          if (audioRef.current && !useSynthFallback) audioRef.current.currentTime = next;
        }}
      >
        {waveHeights.map((h, idx) => {
          const ratio = (idx + 0.5) / WAVE_COUNT;
          return (
            <span
              key={idx}
              className={`mp-wave-seg ${ratio <= progress ? "is-passed" : ""}`}
              style={{ height: `${Math.round(h * 100)}%` }}
            />
          );
        })}
      </div>

      <div className="mp-time-row">
        <span>{formatTime(currentTime)}</span>
        <span>{formatTime(duration)}</span>
      </div>

      <div className="mp-controls">
        <button
          type="button"
          className="mp-btn"
          onClick={() => setIsMuted((prev) => !prev)}
          aria-label={isMuted ? "Unmute" : "Mute"}
        >
          <i
            className={`fa-solid ${isMuted ? "fa-volume-xmark" : "fa-volume-high"}`}
            aria-hidden="true"
          />
        </button>

        <div className="mp-transport">
          <button
            type="button"
            className="mp-btn"
            onClick={() => selectTrack(trackIndex - 1)}
            aria-label="Previous track"
          >
            <i className="fa-solid fa-backward-step" aria-hidden="true" />
          </button>

          <button
            type="button"
            className="mp-btn mp-btn-play"
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            <i
              className={`fa-solid ${isPlaying ? "fa-pause" : "fa-play"}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className="mp-btn"
            onClick={() => selectTrack(trackIndex + 1)}
            aria-label="Next track"
          >
            <i className="fa-solid fa-forward-step" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="mp-btn"
          onClick={() => selectTrack(trackIndex)}
          aria-label="Restart track"
        >
          <i className="fa-solid fa-rotate-left" aria-hidden="true" />
        </button>
      </div>

      {showQueue && (
        <div className="mp-queue">
          {tracks.map((track, idx) => (
            <button
              key={track.id || `${track.title}-${idx}`}
              type="button"
              className={`mp-queue-item ${idx === trackIndex ? "is-current" : ""}`}
              onClick={() => selectTrack(idx)}
            >
              <img
                className="mp-queue-thumb"
                src={track.artwork || (idx % 2 === 0 ? fallbackCoverOne : fallbackCoverTwo)}
                alt=""
                onError={(e) => {
                  e.currentTarget.src = idx % 2 === 0 ? fallbackCoverOne : fallbackCoverTwo;
                }}
              />
              <span className="mp-queue-info">
                <b>{track.title}</b>
                <span>{track.artist}</span>
              </span>
              <span className="mp-queue-dur">{formatTime(track.duration)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
