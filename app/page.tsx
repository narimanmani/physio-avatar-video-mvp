import { ExercisePlayer } from "@/components/exercises/ExercisePlayer";
import {
  exerciseCatalog,
  exerciseValidationResults
} from "@/lib/exercises/catalog";

const disclaimer =
  "These avatar demonstrations are for educational use only and must be reviewed by a licensed physiotherapist before being used as patient guidance.";

export default function Home() {
  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="app-kicker">Code-controlled physiotherapy avatar</p>
          <h1>Physio Avatar Video MVP</h1>
          <p>
            Structured exercise scripts drive avatar pose, timing, voiceover
            cues, safety checks, and future video rendering.
          </p>
        </div>
        <div className="clinical-disclaimer" role="note">
          {disclaimer}
        </div>
      </header>

      <ExercisePlayer
        exercises={exerciseCatalog}
        validationResults={exerciseValidationResults}
      />
    </main>
  );
}
