import { useCallback, useEffect, useRef, useState } from 'react';
import {
  mountAnimeWorldScene,
  type GamePhase,
  type SceneCallbacks,
  type SceneController,
  type SceneHUDState,
} from './scene/SceneManager';
import type { OutfitVariant } from './scene/PlayerController';
import {
  DIALOGUE_NODES,
  INITIAL_QUEST_STATE,
  applyQuestEffect,
  getInitialNodeId,
  type CutsceneId,
  type DialogueChoice,
  type NPCDefinition,
  type QuestEffect,
  type QuestProgressState,
} from './game/questLogic';
import {
  countCollectiblesByKind,
  type CollectibleItem,
  type LandmarkId,
} from './game/collectiblesLogic';
import { soundEngine } from './audio/SoundEngine';
import { GameHUD } from './components/GameHUD';
import { WORLD_CONSTANTS } from './game/worldLogic';

const INITIAL_HUD: SceneHUDState = {
  nearbyNpcId: null,
  nearbyNpcName: null,
  nearbyNpcRole: null,
  nearbyLandmarkId: null,
  nearbyLandmarkLabel: null,
  nearbyLandmarkAction: null,
  promptScreenX: 0,
  promptScreenY: 0,
  promptVisible: false,
  activeBubbleX: 0,
  activeBubbleY: 0,
  activeBubbleVisible: false,
  zoneLabel: 'ZONE A · HILLSIDE STREET',
  playerX: WORLD_CONSTANTS.SPAWN_X,
  playerZ: WORLD_CONSTANTS.SPAWN_Z,
  playerYaw: WORLD_CONSTANTS.SPAWN_YAW,
  cutsceneId: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SceneController | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [phase, setPhase] = useState<GamePhase>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });
  const [hudState, setHudState] = useState<SceneHUDState>(INITIAL_HUD);
  const [questState, setQuestState] = useState<QuestProgressState>(INITIAL_QUEST_STATE);
  const [collectedIds, setCollectedIds] = useState<Set<string>>(() => new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [outfit, setOutfit] = useState<OutfitVariant>('cream');
  const [photoMode, setPhotoMode] = useState(false);
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);

  const questStateRef = useRef(questState);
  questStateRef.current = questState;

  const collectedIdsRef = useRef(collectedIds);
  collectedIdsRef.current = collectedIds;

  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const activeNodeIdRef = useRef(activeNodeId);
  activeNodeIdRef.current = activeNodeId;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMessage(null);
    }, 3200);
  }, []);

  useEffect(() => {
    document.body.dataset.state = phase;
    soundEngine.setPaused(phase === 'paused');
  }, [phase]);

  const applyEffectWithFeedback = useCallback((effect?: QuestEffect) => {
    if (!effect) return;
    setQuestState((prev) => {
      const next = applyQuestEffect(prev, effect);
      if (next.main === 'completed' && prev.main !== 'completed') {
        soundEngine.playQuestComplete();
        controllerRef.current?.setLighthouseLit(true);
      } else if (
        (next.beachcomber === 'completed' && prev.beachcomber !== 'completed') ||
        (next.postcards === 'completed' && prev.postcards !== 'completed')
      ) {
        soundEngine.playQuestComplete();
      }
      return next;
    });
  }, []);

  const handleOpenTalk = useCallback(
    (npcId: NPCDefinition['id']) => {
      const counts = countCollectiblesByKind(collectedIdsRef.current);
      const nodeId = getInitialNodeId(npcId, questStateRef.current, counts);
      const node = DIALOGUE_NODES[nodeId];
      if (node?.effectOnEnter) {
        applyEffectWithFeedback(node.effectOnEnter);
      }
      soundEngine.playTalkChime();
      setActiveNodeId(nodeId);
      controllerRef.current?.setActiveDialogueNpc(npcId);
    },
    [applyEffectWithFeedback]
  );

  const handleLandmarkTrigger = useCallback(
    (landmarkId: LandmarkId) => {
      if (landmarkId === 'postbox') {
        soundEngine.playTalkChime();
        if (questStateRef.current.postcards === 'go_postbox') {
          setQuestState((prev) => ({ ...prev, postcards: 'check_ren' }));
          showToast('POSTCARD MAILED! CHECK WITH REN ON THE OVERPASS.');
        } else {
          showToast('SHIOKAZE VERMILION POSTBOX · READY FOR POSTCARDS!');
        }
        return;
      }

      if (landmarkId === 'secret_shrine') {
        controllerRef.current?.triggerShrineBell();
        soundEngine.playShrineBell();
        const firstTime = !questStateRef.current.secretFound;
        if (firstTime) {
          setQuestState((prev) => ({ ...prev, secretFound: true }));
          controllerRef.current?.startCutscene('secret_shrine');
          showToast('SECRET DISCOVERED: INARI FOX SHRINE (1/1)!');
        } else {
          showToast('THE INARI SHRINE BELL CHIMES SOFTLY IN THE BAMBOO.');
        }
      }
    },
    [showToast]
  );

  const handleCollectiblePickup = useCallback(
    (item: CollectibleItem) => {
      setCollectedIds((prev) => {
        if (prev.has(item.id)) return prev;
        const next = new Set(prev);
        next.add(item.id);
        const counts = countCollectiblesByKind(next);
        soundEngine.playCollectible(next.size);
        if (item.kind === 'shell') {
          showToast(`FOUND ${item.label} (${counts.shells}/${counts.totalShells} SHELLS)`);
        } else {
          showToast(`FOUND ${item.label} (${counts.floats}/${counts.totalFloats} FLOATS)`);
        }
        return next;
      });
    },
    [showToast]
  );

  const handleCutsceneEnd = useCallback(
    (cutsceneId: CutsceneId) => {
      if (cutsceneId === 'lighthouse_beacon') {
        showToast('SHIOKAZE LIGHTHOUSE BEACON IS NOW LIT!');
      } else if (cutsceneId === 'mina_sketch') {
        showToast('RETURN TO HARBOR CAFE TO REPORT BACK TO CHEF SATO!');
      } else if (cutsceneId === 'secret_shrine') {
        showToast('SECRET DISCOVERED: INARI FOX SHRINE (1/1)!');
      }
    },
    [showToast]
  );

  const handlePauseToggle = useCallback(() => {
    if (activeNodeIdRef.current) {
      setActiveNodeId(null);
      controllerRef.current?.setActiveDialogueNpc(null);
      return;
    }
    setPhase((prev) => {
      const next: GamePhase = prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev;
      controllerRef.current?.setPhase(next);
      return next;
    });
  }, []);

  const callbacksRef = useRef<SceneCallbacks>({
    onHUDUpdate: setHudState,
    onTalkTrigger: handleOpenTalk,
    onLandmarkTrigger: handleLandmarkTrigger,
    onCollectiblePickup: handleCollectiblePickup,
    onCutsceneEnd: handleCutsceneEnd,
    onPauseToggle: handlePauseToggle,
    onJumpSFX: () => soundEngine.playJump(),
  });
  callbacksRef.current = {
    onHUDUpdate: setHudState,
    onTalkTrigger: handleOpenTalk,
    onLandmarkTrigger: handleLandmarkTrigger,
    onCollectiblePickup: handleCollectiblePickup,
    onCutsceneEnd: handleCutsceneEnd,
    onPauseToggle: handlePauseToggle,
    onJumpSFX: () => soundEngine.playJump(),
  };

  // Mount Three.js scene once in isolated sibling container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const ctrl = mountAnimeWorldScene(container, callbacksRef);
    controllerRef.current = ctrl;
    ctrl.setPhase(phaseRef.current);

    return () => {
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
      ctrl.dispose();
      controllerRef.current = null;
      soundEngine.dispose();
    };
  }, []);

  // Enter / Space handshake on Title Screen
  useEffect(() => {
    if (phase !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        setPhase('playing');
        controllerRef.current?.setPhase('playing');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  const handleStartGame = useCallback(() => {
    setPhase('playing');
    controllerRef.current?.setPhase('playing');
  }, []);

  const handleResumeToggle = useCallback(() => {
    setPhase((prev) => {
      const next = prev === 'paused' ? 'playing' : 'paused';
      controllerRef.current?.setPhase(next);
      return next;
    });
  }, []);

  const handleRestartGame = useCallback(() => {
    setActiveNodeId(null);
    controllerRef.current?.resetPlayerToSpawn();
    controllerRef.current?.setPhase('playing');
    setPhase('playing');
  }, []);

  const handleReturnToTitle = useCallback(() => {
    setActiveNodeId(null);
    setPhotoMode(false);
    controllerRef.current?.setPhotoMode(false);
    controllerRef.current?.resetPlayerToSpawn();
    controllerRef.current?.setPhase('title');
    setPhase('title');
  }, []);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => {
      const next = !prev;
      soundEngine.setAmbientEnabled(next);
      return next;
    });
  }, []);

  const handleToggleOutfit = useCallback(() => {
    setOutfit((prev) => {
      const next: OutfitVariant = prev === 'cream' ? 'yellow' : 'cream';
      controllerRef.current?.setOutfit(next);
      return next;
    });
  }, []);

  const handleTogglePhotoMode = useCallback(() => {
    setPhotoMode((prev) => {
      const next = !prev;
      if (next && activeNodeIdRef.current) {
        setActiveNodeId(null);
        controllerRef.current?.setActiveDialogueNpc(null);
      }
      controllerRef.current?.setPhotoMode(next);
      return next;
    });
  }, []);

  const handleCaptureSnapshot = useCallback(() => {
    const dataUrl = controllerRef.current?.captureScreenshot();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = 'shiokaze-hills-photo.png';
    link.href = dataUrl;
    link.click();
  }, []);

  const handleSelectChoice = useCallback(
    (choice: DialogueChoice) => {
      if (choice.effect) {
        applyEffectWithFeedback(choice.effect);
      }
      const nextNode = DIALOGUE_NODES[choice.nextNodeId];
      if (nextNode?.effectOnEnter) {
        applyEffectWithFeedback(nextNode.effectOnEnter);
      }
      const cutsceneId = choice.triggerCutscene ?? nextNode?.triggerCutscene;
      if (cutsceneId) {
        setActiveNodeId(null);
        controllerRef.current?.setActiveDialogueNpc(null);
        controllerRef.current?.startCutscene(cutsceneId);
        return;
      }
      soundEngine.playTalkChime();
      setActiveNodeId(choice.nextNodeId);
    },
    [applyEffectWithFeedback]
  );

  const handleCloseDialogue = useCallback(() => {
    setActiveNodeId(null);
    controllerRef.current?.setActiveDialogueNpc(null);
  }, []);

  const handleSkipCutscene = useCallback(() => {
    controllerRef.current?.skipCutscene();
  }, []);

  const handleVirtualStickMove = useCallback((x: number, y: number) => {
    controllerRef.current?.setVirtualStick(x, y);
  }, []);

  const handleTypeBlip = useCallback(() => {
    soundEngine.playTypeBlip();
  }, []);

  const activeDialogue = activeNodeId ? DIALOGUE_NODES[activeNodeId] ?? null : null;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#7fd1d8]">
      <div
        ref={canvasMountRef}
        data-testid="world-canvas"
        className="h-full w-full"
      />
      <GameHUD
        phase={phase}
        hudState={hudState}
        questState={questState}
        collectedIds={collectedIds}
        toastMessage={toastMessage}
        audioEnabled={audioEnabled}
        outfit={outfit}
        photoMode={photoMode}
        activeDialogue={activeDialogue}
        onStartGame={handleStartGame}
        onResumeGame={handleResumeToggle}
        onRestartGame={handleRestartGame}
        onReturnToTitle={handleReturnToTitle}
        onToggleAudio={handleToggleAudio}
        onToggleOutfit={handleToggleOutfit}
        onTogglePhotoMode={handleTogglePhotoMode}
        onCaptureSnapshot={handleCaptureSnapshot}
        onOpenTalk={handleOpenTalk}
        onTriggerLandmark={handleLandmarkTrigger}
        onSkipCutscene={handleSkipCutscene}
        onSelectChoice={handleSelectChoice}
        onCloseDialogue={handleCloseDialogue}
        onVirtualStickMove={handleVirtualStickMove}
        onTypeBlip={handleTypeBlip}
      />
    </main>
  );
}
