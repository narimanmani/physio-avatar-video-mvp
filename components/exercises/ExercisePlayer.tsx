"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AvatarScene } from "@/components/avatar/AvatarScene";
import type { ExerciseValidationResult } from "@/lib/exercises/validation";
import type { PlaybackSnapshot } from "@/types/avatar";
import type { CameraView, Exercise } from "@/types/exercise";

interface ExercisePlayerProps {
  exercises: Exercise[];
  validationResults: ExerciseValidationResult[];
}

const initialPlaybackSnapshot: PlaybackSnapshot = {
  isPlaying: false,
  isComplete: false,
  currentRep: 1,
  totalReps: 1,
  phase: "Ready",
  elapsedSeconds: 0,
  progress: 0
};

function formatEquipment(equipment: string[]) {
  return equipment.length > 0 ? equipment.join(", ") : "No equipment";
}

export function ExercisePlayer({
  exercises,
  validationResults
}: ExercisePlayerProps) {
  const [selectedExerciseId, setSelectedExerciseId] = useState(exercises[0]?.exerciseId ?? "");
  const selectedExercise = useMemo(
    () =>
      exercises.find((exercise) => exercise.exerciseId === selectedExerciseId) ??
      exercises[0],
    [exercises, selectedExerciseId]
  );
  const [cameraView, setCameraView] = useState<CameraView>(
    () => exercises[0]?.cameraViews[0] ?? "front"
  );
  const [playbackMode, setPlaybackMode] = useState<"playing" | "paused">("paused");
  const [resetKey, setResetKey] = useState(0);
  const [tempoScale, setTempoScale] = useState(1);
  const [snapshot, setSnapshot] = useState<PlaybackSnapshot>({
    ...initialPlaybackSnapshot,
    totalReps: selectedExercise?.reps ?? 1
  });

  const validationResult = useMemo(
    () =>
      validationResults.find(
        (result) => result.exerciseId === selectedExercise?.exerciseId
      ),
    [selectedExercise?.exerciseId, validationResults]
  );

  useEffect(() => {
    if (!selectedExercise) {
      return;
    }

    setCameraView(selectedExercise.cameraViews[0] ?? "front");
    setPlaybackMode("paused");
    setTempoScale(selectedExercise.tempo.speedMultiplier);
    setSnapshot({
      ...initialPlaybackSnapshot,
      totalReps: selectedExercise.reps
    });
    setResetKey((value) => value + 1);
  }, [selectedExercise]);

  const handleReset = useCallback(() => {
    setPlaybackMode("paused");
    setResetKey((value) => value + 1);
  }, []);

  const handlePlaybackUpdate = useCallback((nextSnapshot: PlaybackSnapshot) => {
    setSnapshot(nextSnapshot);
  }, []);

  useEffect(() => {
    if (snapshot.isComplete) {
      setPlaybackMode("paused");
    }
  }, [snapshot.isComplete]);

  if (!selectedExercise) {
    return (
      <section className="control-panel">
        No exercises are available. Add JSON files under /data/exercises.
      </section>
    );
  }

  const instructionText =
    snapshot.cue ?? selectedExercise.voiceoverText ?? "Follow the exercise script.";

  return (
    <section className="exercise-player">
      <div className="viewer-panel">
        <AvatarScene
          exercise={selectedExercise}
          cameraView={cameraView}
          playbackMode={playbackMode}
          resetKey={resetKey}
          tempoScale={tempoScale}
          onPlaybackUpdate={handlePlaybackUpdate}
        />
      </div>

      <aside className="control-panel" aria-label="Exercise player controls">
        <label>
          <span className="field-label">Exercise script</span>
          <select
            className="exercise-select"
            value={selectedExercise.exerciseId}
            onChange={(event) => setSelectedExerciseId(event.target.value)}
          >
            {exercises.map((exercise) => (
              <option key={exercise.exerciseId} value={exercise.exerciseId}>
                {exercise.title}
              </option>
            ))}
          </select>
        </label>

        <div className="exercise-heading">
          <h2>{selectedExercise.title}</h2>
          <p>{selectedExercise.description}</p>
        </div>

        <div className="meta-row" aria-label="Exercise metadata">
          <span className="meta-chip">{selectedExercise.bodyPart}</span>
          <span className="meta-chip">{selectedExercise.difficulty}</span>
          <span className="meta-chip">{formatEquipment(selectedExercise.equipment)}</span>
        </div>

        <div className="control-group">
          <span className="field-label">Camera view</span>
          <div className="segmented-control" role="group" aria-label="Camera view">
            {selectedExercise.cameraViews.map((view) => (
              <button
                key={view}
                type="button"
                aria-pressed={cameraView === view}
                onClick={() => setCameraView(view)}
              >
                {view === "front" ? "Front" : "Side"}
              </button>
            ))}
          </div>
        </div>

        <div className="control-group">
          <span className="field-label">Playback</span>
          <div className="playback-row">
            <button
              className="icon-button primary"
              type="button"
              aria-label="Play exercise"
              title="Play"
              onClick={() => setPlaybackMode("playing")}
            >
              <Play size={20} fill="currentColor" />
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label="Pause exercise"
              title="Pause"
              onClick={() => setPlaybackMode("paused")}
            >
              <Pause size={20} fill="currentColor" />
            </button>
            <button
              className="icon-button"
              type="button"
              aria-label="Reset exercise"
              title="Reset"
              onClick={handleReset}
            >
              <RotateCcw size={20} />
            </button>
          </div>
        </div>

        <div className="control-group">
          <span className="field-label">Tempo</span>
          <div className="tempo-row">
            <input
              aria-label="Tempo scale"
              max={1.5}
              min={0.5}
              onChange={(event) => setTempoScale(Number(event.target.value))}
              step={0.25}
              type="range"
              value={tempoScale}
            />
            <span className="tempo-value">{tempoScale.toFixed(2)}x</span>
          </div>
        </div>

        <div className="status-grid">
          <div className="status-tile">
            <span>Rep</span>
            <strong>
              {snapshot.currentRep} / {selectedExercise.reps}
            </strong>
          </div>
          <div className="status-tile">
            <span>Phase</span>
            <strong>{snapshot.phase}</strong>
          </div>
        </div>

        <div className="instruction-box">
          <p>{instructionText}</p>
        </div>

        <div className="control-group">
          <span className="field-label">Safety notes</span>
          <ul className="clinical-list">
            {selectedExercise.safetyNotes.map((note) => (
              <li key={note.id}>{note.text}</li>
            ))}
          </ul>
        </div>

        <div className="control-group">
          <span className="field-label">Stop conditions</span>
          <ul className="clinical-list stop">
            {selectedExercise.stopConditions.map((condition) => (
              <li key={condition}>{condition}</li>
            ))}
          </ul>
        </div>

        {process.env.NODE_ENV !== "production" &&
        validationResult &&
        !validationResult.isValid ? (
          <div className="validation-panel" role="alert">
            <strong>Exercise validation errors</strong>
            <ul>
              {validationResult.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>
    </section>
  );
}
