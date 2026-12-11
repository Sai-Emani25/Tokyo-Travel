import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  CheckCircle2,
  Compass,
  Download,
  FastForward,
  Gamepad2,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Shell,
  Shirt,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GamePhase, SceneHUDState } from '../scene/SceneManager';
import type { OutfitVariant } from '../scene/PlayerController';
import {
  CUTSCENE_DEFS,
  getQuestObjectiveText,
  getSideQuestSummaries,
  type DialogueChoice,
  type DialogueNode,
  type QuestProgressState,
} from '../game/questLogic';
import {
  countCollectiblesByKind,
  type LandmarkId,
} from '../game/collectiblesLogic';
import { MiniMap } from './MiniMap';

interface GameHUDProps {
  phase: GamePhase;
  hudState: SceneHUDState;
  questState: QuestProgressState;
  collectedIds: ReadonlySet<string>;
  toastMessage: string | null;
  audioEnabled: boolean;
  outfit: OutfitVariant;
  photoMode: boolean;
  activeDialogue: DialogueNode | null;
  onStartGame: () => void;
  onResumeGame: () => void;
  onRestartGame: () => void;
  onReturnToTitle: () => void;
  onToggleAudio: () => void;
  onToggleOutfit: () => void;
  onTogglePhotoMode: () => void;
  onCaptureSnapshot: () => void;
  onOpenTalk: (npcId: NonNullable<SceneHUDState['nearbyNpcId']>) => void;
  onTriggerLandmark: (landmarkId: LandmarkId) => void;
  onSkipCutscene: () => void;
  onSelectChoice: (choice: DialogueChoice) => void;
  onCloseDialogue: () => void;
  onVirtualStickMove: (x: number, y: number) => void;
  onTypeBlip: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  phase,
  hudState,
  questState,
  collectedIds,
  toastMessage,
  audioEnabled,
  outfit,
  photoMode,
  activeDialogue,
  onStartGame,
  onResumeGame,
  onRestartGame,
  onReturnToTitle,
  onToggleAudio,
  onToggleOutfit,
  onTogglePhotoMode,
  onCaptureSnapshot,
  onOpenTalk,
  onTriggerLandmark,
  onSkipCutscene,
  onSelectChoice,
  onCloseDialogue,
  onVirtualStickMove,
  onTypeBlip,
}) => {
  const [questOpen, setQuestOpen] = useState(true);
  const [mapOpen, setMapOpen] = useState(true);
  const [showJoystick, setShowJoystick] = useState(false);
  const [typedLength, setTypedLength] = useState(0);
  const [stickOffset, setStickOffset] = useState({ x: 0, y: 0 });
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const stickDraggingRef = useRef(false);

  const objective = getQuestObjectiveText(questState);
  const counts = countCollectiblesByKind(collectedIds);
  const sideQuests = getSideQuestSummaries(questState, counts);

  const onTypeBlipRef = useRef(onTypeBlip);
  onTypeBlipRef.current = onTypeBlip;

  // Typewriter text animation for comic speech bubble
  useEffect(() => {
    if (!activeDialogue) {
      setTypedLength(0);
      return;
    }
    setTypedLength(0);
    const fullLen = activeDialogue.text.length;
    const timer = window.setInterval(() => {
      setTypedLength((prev) => {
        if (prev >= fullLen) {
          clearInterval(timer);
          return prev;
        }
        if (prev % 3 === 0) {
          onTypeBlipRef.current();
        }
        return prev + 1;
      });
    }, 22);
    return () => clearInterval(timer);
  }, [activeDialogue]);

  // Keyboard shortcuts [H] Photo Mode and [M] Mini-Map toggle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === 'playing' && !hudState.cutsceneId && e.code === 'KeyH' && !e.repeat) {
        onTogglePhotoMode();
      }
      if (phase === 'playing' && !hudState.cutsceneId && e.code === 'KeyM' && !e.repeat) {
        setMapOpen((v) => !v);
      }
      if (phase === 'playing' && activeDialogue && (e.code === 'Escape' || e.code === 'Enter')) {
        if (typedLength < activeDialogue.text.length) {
          e.stopPropagation();
          setTypedLength(activeDialogue.text.length);
        } else if (!activeDialogue.choices || activeDialogue.choices.length === 0) {
          e.stopPropagation();
          onCloseDialogue();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, hudState.cutsceneId, activeDialogue, typedLength, onTogglePhotoMode, onCloseDialogue]);

  const handleStickPointer = (clientX: number, clientY: number) => {
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setStickOffset({ x: dx, y: dy });
    onVirtualStickMove(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    stickDraggingRef.current = false;
    setStickOffset({ x: 0, y: 0 });
    onVirtualStickMove(0, 0);
  };

  // =========================================================================
  // TITLE SCREEN
  // =========================================================================
  if (phase === 'title') {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
        <div className="pointer-events-auto max-w-md pt-2">
          <svg
            viewBox="0 0 420 150"
            className="w-full max-w-[380px] drop-shadow-[4px_4px_0px_#1d222b]"
            aria-label="Shiokaze Hills"
          >
            <circle cx="44" cy="48" r="28" fill="#f2b84b" stroke="#1d222b" strokeWidth="5" />
            <path
              d="M24 52 Q34 40 44 52 T64 52"
              fill="none"
              stroke="#1d222b"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M27 62 Q36 53 45 62 T62 62"
              fill="none"
              stroke="#fffdf8"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            <text
              x="86"
              y="42"
              fill="#fffdf8"
              stroke="#1d222b"
              strokeWidth="6"
              paintOrder="stroke fill"
              fontSize="20"
              fontWeight="900"
              letterSpacing="3"
            >
              潮風ヒルズ · COASTAL TOWN
            </text>
            <text
              x="84"
              y="92"
              fill="#fffdf8"
              stroke="#1d222b"
              strokeWidth="9"
              paintOrder="stroke fill"
              fontSize="44"
              fontWeight="900"
              letterSpacing="1.5"
            >
              SHIOKAZE
            </text>
            <text
              x="86"
              y="132"
              fill="#f2b84b"
              stroke="#1d222b"
              strokeWidth="8"
              paintOrder="stroke fill"
              fontSize="36"
              fontWeight="900"
              letterSpacing="4"
            >
              HILLS
            </text>
          </svg>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartGame();
              }}
              className="comic-btn inline-flex items-center gap-2.5 rounded-xl bg-[#f2b84b] px-7 py-3.5 text-lg font-black tracking-wider text-[#1d222b]"
            >
              <Play className="h-5 w-5 fill-[#1d222b]" />
              ENTER TOWN
            </button>
          </div>
        </div>

        <div className="text-center text-xs font-extrabold tracking-widest text-[#fffdf8] uppercase drop-shadow-[0_2px_0_#1d222b] sm:text-sm">
          WASD Move · Shift Sprint · Space Jump · Mouse Drag Orbit · E Talk · M Map · Esc Pause
        </div>
      </div>
    );
  }

  // =========================================================================
  // CINEMATIC CUTSCENE LETTERBOX OVERLAY
  // =========================================================================
  if (phase === 'playing' && hudState.cutsceneId) {
    const cut = CUTSCENE_DEFS[hudState.cutsceneId];
    return (
      <div
        data-testid="cutscene-overlay"
        data-cutscene-id={cut.id}
        className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between"
      >
        <div className="h-14 w-full border-b-4 border-[#1d222b] bg-[#1d222b] sm:h-16" />

        <div className="flex flex-col items-center gap-3 border-t-4 border-[#1d222b] bg-[#1d222b] px-5 py-4 text-[#fffdf8] sm:flex-row sm:justify-between sm:px-8">
          <div className="text-center sm:text-left">
            <div className="text-[11px] font-black tracking-widest text-[#f2b84b]">
              {cut.title}
            </div>
            <p className="mt-0.5 text-xs font-extrabold tracking-wide uppercase sm:text-sm">
              {cut.caption}
            </p>
          </div>

          <button
            type="button"
            data-testid="cutscene-skip-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onSkipCutscene();
            }}
            className="comic-btn pointer-events-auto inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#f2b84b] px-4 py-2 text-xs font-black tracking-wider text-[#1d222b]"
          >
            <FastForward className="h-4 w-4" />
            SKIP [SPACE]
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PHOTO MODE MINIMAL OVERLAY
  // =========================================================================
  if (phase === 'playing' && photoMode) {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-end p-5">
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onCaptureSnapshot();
            }}
            aria-label="Save Screenshot"
            className="comic-btn inline-flex items-center gap-2 rounded-xl bg-[#f2b84b] px-4 py-2.5 text-xs font-black tracking-wider text-[#1d222b]"
          >
            <Download className="h-4 w-4" />
            SNAP
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePhotoMode();
            }}
            aria-label="Exit Photo Mode"
            className="comic-btn inline-flex items-center gap-2 rounded-xl bg-[#fffdf8] px-4 py-2.5 text-xs font-black tracking-wider text-[#1d222b]"
          >
            <X className="h-4 w-4" />
            EXIT PHOTO [H]
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PLAYING HUD + COMIC BUBBLES + PAUSE MODAL
  // =========================================================================
  const clampedPromptX = Math.max(115, Math.min(window.innerWidth - 115, hudState.promptScreenX));
  const clampedPromptY = Math.max(70, Math.min(window.innerHeight - 100, hudState.promptScreenY - 14));

  const clampedBubbleX = Math.max(185, Math.min(window.innerWidth - 185, hudState.activeBubbleX));
  const clampedBubbleY = Math.max(185, Math.min(window.innerHeight - 120, hudState.activeBubbleY - 16));

  const isTypingFinished = activeDialogue ? typedLength >= activeDialogue.text.length : false;

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Top-Center Discovery / Pickup Toast */}
      {toastMessage && (
        <div className="pointer-events-none fixed top-4 left-1/2 z-30 -translate-x-1/2">
          <div
            data-testid="game-toast"
            className="comic-panel-sm rounded-xl bg-[#f2b84b] px-4 py-1.5 text-center text-[11px] font-black tracking-wider text-[#1d222b] sm:text-xs"
          >
            {toastMessage}
          </div>
        </div>
      )}

      {/* Top-Left Zone Stamp + Collapsible Comic Mini-Map */}
      <div className="absolute top-3 left-3 flex flex-col items-start gap-2 sm:top-4 sm:left-4">
        <div className="flex items-center gap-1.5">
          <div
            data-testid="zone-stamp"
            className="comic-panel-sm inline-flex max-w-[148px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-black tracking-wider text-[#1d222b] sm:max-w-none sm:gap-2 sm:px-3 sm:text-xs"
          >
            <Compass className="h-3.5 w-3.5 shrink-0 text-[#1f8ac0] sm:h-4 sm:w-4" />
            <span className="truncate">{hudState.zoneLabel}</span>
          </div>
          <button
            type="button"
            aria-label="Toggle Mini-Map"
            aria-expanded={mapOpen}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setMapOpen((v) => !v);
            }}
            title="Mini-Map [M]"
            className={`comic-btn pointer-events-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-black tracking-wider text-[#1d222b] sm:text-xs ${
              mapOpen ? 'bg-[#f2b84b]' : 'bg-[#fffdf8]'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">MAP</span>
          </button>
        </div>

        {mapOpen && (
          <MiniMap
            playerX={hudState.playerX}
            playerZ={hudState.playerZ}
            playerYaw={hudState.playerYaw}
            questState={questState}
            collectedIds={collectedIds}
          />
        )}
      </div>

      {/* Top-Right Quest Tracker, Side Quests, Beach Collectibles & Secret */}
      <div className="pointer-events-auto absolute top-3 right-3 flex flex-col items-end gap-2 sm:top-4 sm:right-4 sm:gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Toggle Quest Log"
            aria-expanded={questOpen}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setQuestOpen((v) => !v);
            }}
            className="comic-btn inline-flex items-center gap-2 rounded-xl bg-[#fffdf8] px-3 py-1.5 text-xs font-black tracking-wider text-[#1d222b] sm:px-3.5 sm:py-2"
          >
            {questState.main === 'completed' ? (
              <CheckCircle2 className="h-4 w-4 text-[#4b8f7a]" />
            ) : (
              <BookOpen className="h-4 w-4 text-[#d94e43]" />
            )}
            <span>QUESTS</span>
          </button>

          <button
            type="button"
            aria-label="Pause Game"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onResumeGame();
            }}
            className="comic-btn flex h-8 w-8 items-center justify-center rounded-xl bg-[#fffdf8] text-[#1d222b] sm:h-9 sm:w-9"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>

        {questOpen && (
          <div
            data-testid="quest-panel"
            className="comic-panel w-52 rounded-xl p-2.5 text-[#1d222b] sm:w-68 sm:p-3"
          >
            {/* Main Story Objective */}
            <div className="flex items-center justify-between border-b-2 border-[#1d222b]/15 pb-1">
              <span className="text-[10px] font-black tracking-widest text-[#1f8ac0]">
                MAIN STORY
              </span>
              <span className="tabular-nums rounded bg-[#f2b84b] px-1.5 py-0.5 text-[9px] font-black">
                {questState.main === 'completed' ? 'DONE' : 'ACTIVE'}
              </span>
            </div>
            <p className="mt-1.5 text-xs font-black tracking-wide">{objective.title}</p>
            <p className="mt-0.5 text-[10px] leading-snug font-bold text-[#3f5763] sm:text-[11px]">
              {objective.detail}
            </p>

            {/* Side Quests */}
            <div className="mt-2 border-t-2 border-[#1d222b]/15 pt-1.5">
              <div className="text-[9px] font-black tracking-widest text-[#5c7c89]">
                SIDE QUESTS
              </div>
              <div className="mt-1 space-y-1">
                {sideQuests.map((sq) => (
                  <div
                    key={sq.id}
                    className="flex items-center justify-between gap-1 text-[10px] font-black"
                  >
                    <span className="truncate">{sq.title}</span>
                    <span
                      className={`shrink-0 rounded px-1 py-0.5 text-[9px] ${
                        sq.done ? 'bg-[#74b588] text-[#1d222b]' : 'bg-[#f4efe6] text-[#3f5763]'
                      }`}
                    >
                      {sq.progress}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Beach Collectibles & Secret Counters */}
            <div
              data-testid="collectibles-counter"
              className="mt-2 flex items-center justify-between border-t-2 border-[#1d222b]/15 pt-1.5 text-[10px] font-black tracking-wide"
            >
              <span className="inline-flex items-center gap-1" title="Seashells">
                <Shell className="h-3.5 w-3.5 text-[#d94e43]" />
                <span className="tabular-nums">
                  {counts.shells}/{counts.totalShells}
                </span>
              </span>
              <span className="inline-flex items-center gap-1" title="Glass Floats">
                <span
                  className="inline-block h-3 w-3 rounded-full border-2 border-[#1d222b] bg-[#4cc4cf]"
                  aria-hidden="true"
                />
                <span className="tabular-nums">
                  {counts.floats}/{counts.totalFloats}
                </span>
              </span>
              <span className="inline-flex items-center gap-1" title="Town Secret">
                <Sparkles className="h-3.5 w-3.5 text-[#e09d1f]" />
                <span className="tabular-nums">{questState.secretFound ? '1/1' : '0/1'}</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Right Stack of 3 Clean Icon Buttons */}
      <div className="pointer-events-auto absolute right-4 bottom-5 flex flex-col items-end gap-2.5">
        <button
          type="button"
          aria-label={audioEnabled ? 'Mute Ambient Audio' : 'Enable Ambient Audio'}
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleAudio();
          }}
          title={audioEnabled ? 'Sound: ON' : 'Sound: OFF'}
          className={`comic-btn flex h-11 w-11 items-center justify-center rounded-xl ${
            audioEnabled ? 'bg-[#7fd1d8]' : 'bg-[#fffdf8]'
          } text-[#1d222b]`}
        >
          {audioEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>

        <button
          type="button"
          aria-label={`Switch Outfit (Current: ${outfit === 'cream' ? 'Cream Sweater' : 'Golden Yellow Tee'})`}
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleOutfit();
          }}
          title={outfit === 'cream' ? 'Outfit: Cream Sweater' : 'Outfit: Golden Tee'}
          className={`comic-btn relative flex h-11 w-11 items-center justify-center rounded-xl ${
            outfit === 'yellow' ? 'bg-[#f2b84b]' : 'bg-[#f4efe6]'
          } text-[#1d222b]`}
        >
          <Shirt className="h-5 w-5" />
        </button>

        <button
          type="button"
          aria-label="Enter Photo Mode"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onTogglePhotoMode();
          }}
          title="Photo Mode [H]"
          className="comic-btn flex h-11 w-11 items-center justify-center rounded-xl bg-[#fffdf8] text-[#1d222b]"
        >
          <Camera className="h-5 w-5" />
        </button>
      </div>

      {/* Optional On-Screen Virtual Joystick Fallback (Bottom-Left) */}
      <div className="pointer-events-auto absolute bottom-5 left-4 flex flex-col items-start gap-2">
        {showJoystick && (
          <div
            ref={stickBaseRef}
            onPointerDown={(e) => {
              stickDraggingRef.current = true;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              handleStickPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (stickDraggingRef.current) {
                handleStickPointer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
            className="comic-panel relative flex h-24 w-24 touch-none items-center justify-center rounded-full bg-[#fffdf8]/90"
            aria-label="Virtual Movement Joystick"
          >
            <div
              className="h-9 w-9 rounded-full border-2 border-[#1d222b] bg-[#f2b84b]"
              style={{
                transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)`,
              }}
            />
          </div>
        )}
        <button
          type="button"
          aria-label="Toggle On-Screen Joystick"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            setShowJoystick((v) => !v);
          }}
          className={`comic-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black text-[#1d222b] ${
            showJoystick ? 'bg-[#f2b84b]' : 'bg-[#fffdf8]'
          }`}
        >
          <Gamepad2 className="h-4 w-4" />
          <span>PAD</span>
        </button>
      </div>

      {/* 3D-Anchored Proximity Prompt (NPC or Interactive Landmark) */}
      {phase === 'playing' &&
        !activeDialogue &&
        (hudState.nearbyNpcId || hudState.nearbyLandmarkId) &&
        hudState.promptVisible && (
          <button
            type="button"
            data-talk-prompt="true"
            onClick={(e) => {
              e.currentTarget.blur();
              if (hudState.nearbyNpcId) onOpenTalk(hudState.nearbyNpcId);
              else if (hudState.nearbyLandmarkId) onTriggerLandmark(hudState.nearbyLandmarkId);
            }}
            style={{
              left: `${clampedPromptX}px`,
              top: `${clampedPromptY}px`,
              transform: 'translate(-50%, -100%)',
            }}
            className="comic-btn pointer-events-auto absolute flex items-center gap-2 rounded-xl bg-[#fffdf8] px-3.5 py-2 text-xs font-black tracking-wider whitespace-nowrap text-[#1d222b]"
          >
            <span className="rounded bg-[#f2b84b] px-1.5 py-0.5 text-[11px] font-black">
              E
            </span>
            <span>
              {hudState.nearbyNpcId
                ? `TALK · ${hudState.nearbyNpcName}`
                : `${hudState.nearbyLandmarkAction} · ${hudState.nearbyLandmarkLabel}`}
            </span>
          </button>
        )}

      {/* 3D-Anchored Comic-Book Speech Bubble */}
      {phase === 'playing' && activeDialogue && hudState.activeBubbleVisible && (
        <div
          role="dialog"
          aria-label={`Dialogue with ${activeDialogue.speaker}`}
          style={{
            left: `${clampedBubbleX}px`,
            top: `${clampedBubbleY}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className="pointer-events-auto absolute w-[330px] max-w-[88vw]"
        >
          <div className="comic-panel relative rounded-2xl p-4 text-[#1d222b]">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="rounded-md border-2 border-[#1d222b] bg-[#f2b84b] px-2 py-0.5 text-[11px] font-black tracking-widest">
                {activeDialogue.speaker}
              </span>
              <button
                type="button"
                aria-label="Close Dialogue"
                onClick={onCloseDialogue}
                className="rounded-md p-0.5 text-[#1d222b] hover:bg-[#1d222b]/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p
              onClick={() => {
                if (!isTypingFinished) {
                  setTypedLength(activeDialogue.text.length);
                }
              }}
              className="min-h-[3.2rem] cursor-pointer text-xs leading-relaxed font-extrabold tracking-wide uppercase"
            >
              {activeDialogue.text.slice(0, typedLength)}
            </p>

            {isTypingFinished && activeDialogue.choices && activeDialogue.choices.length > 0 && (
              <div className="mt-3 flex flex-col gap-2">
                {activeDialogue.choices.map((choice) => (
                  <button
                    key={choice.label}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectChoice(choice);
                    }}
                    className="comic-btn w-full rounded-lg bg-[#7fd1d8] px-3 py-1.5 text-left text-xs font-black tracking-wide text-[#1d222b]"
                  >
                    ▶ {choice.label}
                  </button>
                ))}
              </div>
            )}

            {isTypingFinished && (!activeDialogue.choices || activeDialogue.choices.length === 0) && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCloseDialogue();
                  }}
                  className="comic-btn rounded-lg bg-[#f4efe6] px-3 py-1 text-[11px] font-black tracking-wider text-[#1d222b]"
                >
                  CLOSE [ENTER]
                </button>
              </div>
            )}

            <div
              className="absolute -bottom-3.5 left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-r-[3px] border-b-[3px] border-[#1d222b] bg-[#fffdf8]"
              aria-hidden="true"
            />
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#1d222b]/45 p-4">
          <div
            role="dialog"
            aria-label="Game Paused"
            className="comic-panel w-full max-w-sm rounded-2xl p-6 text-[#1d222b]"
          >
            <h2 className="text-center text-2xl font-black tracking-wider">PAUSED</h2>
            <p className="mt-1 text-center text-xs font-bold tracking-wide text-[#3f5763]">
              SHIOKAZE HILLS · {objective.title}
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResumeGame}
                className="comic-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2b84b] py-2.5 text-sm font-black tracking-wider"
              >
                <Play className="h-4 w-4 fill-[#1d222b]" />
                RESUME
              </button>
              <button
                type="button"
                onClick={onRestartGame}
                className="comic-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[#7fd1d8] py-2.5 text-sm font-black tracking-wider"
              >
                <RotateCcw className="h-4 w-4" />
                RESET POSITION
              </button>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="comic-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[#fffdf8] py-2.5 text-sm font-black tracking-wider"
              >
                TITLE SCREEN
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
