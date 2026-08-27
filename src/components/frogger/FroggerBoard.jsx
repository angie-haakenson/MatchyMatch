import { useState, useEffect, useRef, useCallback } from "react";

// ── Constants ────────────────────────────────────────────────────────────────

const COLS = 13;
const ROWS = 13;
const CELL = 30; // px per cell

// Lane types: safe zones, roads with cars, river with logs/turtles
const LANES = [
  { type: "safe", color: "#4caf50" },      // Row 12 - Start (bottom)
  { type: "road", dir: "left", speed: 2 },  // Row 11
  { type: "road", dir: "right", speed: 1.5 }, // Row 10
  { type: "road", dir: "left", speed: 2.5 }, // Row 9
  { type: "road", dir: "right", speed: 2 }, // Row 8
  { type: "road", dir: "left", speed: 1.8 }, // Row 7
  { type: "safe", color: "#8b4513" },      // Row 6 - Middle safe zone
  { type: "water", dir: "right", speed: 1.2 }, // Row 5
  { type: "water", dir: "left", speed: 1.5 }, // Row 4
  { type: "water", dir: "right", speed: 1.8 }, // Row 3
  { type: "water", dir: "left", speed: 1.3 }, // Row 2
  { type: "water", dir: "right", speed: 1.6 }, // Row 1
  { type: "goal", color: "#ffd700" },       // Row 0 - Goal (top)
];

// Cars and logs configuration
function initObstacles() {
  const obstacles = [];
  LANES.forEach((lane, row) => {
    if (lane.type === "road") {
      // Cars - vary count based on row
      const count = 2 + (row % 2);
      const spacing = COLS / count;
      for (let i = 0; i < count; i++) {
        obstacles.push({
          row,
          x: i * spacing + Math.random() * 2,
          width: 2,
          type: "car",
          emoji: ["🚗", "🚕", "🚙", "🚌"][i % 4],
        });
      }
    } else if (lane.type === "water") {
      // Logs and turtles
      const count = 2;
      const spacing = COLS / count;
      for (let i = 0; i < count; i++) {
        const isLog = i % 2 === 0;
        obstacles.push({
          row,
          x: i * spacing + Math.random() * 2,
          width: isLog ? 3 : 2,
          type: isLog ? "log" : "turtle",
          emoji: isLog ? "🪵" : "🐢",
        });
      }
    }
  });
  return obstacles;
}

function initState() {
  return {
    frog: { x: Math.floor(COLS / 2), y: ROWS - 1 }, // Start at bottom center
    obstacles: initObstacles(),
    lives: 3,
    score: 0,
    status: "idle", // 'idle' | 'playing' | 'paused' | 'won' | 'lost'
    onLog: null, // Track if frog is on a log/turtle
  };
}

// ── Canvas renderer ───────────────────────────────────────────────────────────

function drawGame(ctx, state, dark) {
  const W = COLS * CELL;
  const H = ROWS * CELL;

  // Background
  ctx.fillStyle = dark ? "#1c1c1e" : "#f2f2f7";
  ctx.fillRect(0, 0, W, H);

  // Draw lanes
  LANES.forEach((lane, row) => {
    const y = row * CELL;
    if (lane.type === "safe" || lane.type === "goal") {
      ctx.fillStyle = lane.color;
      ctx.fillRect(0, y, W, CELL);
    } else if (lane.type === "road") {
      // Gray road
      ctx.fillStyle = "#555";
      ctx.fillRect(0, y, W, CELL);
      // Road lines
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(0, y + CELL / 2);
      ctx.lineTo(W, y + CELL / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (lane.type === "water") {
      // Blue water
      ctx.fillStyle = "#2196F3";
      ctx.fillRect(0, y, W, CELL);
      // Water pattern
      ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(i * 100 + ((Date.now() / 50) % 100), y + 5, 50, 2);
        ctx.fillRect(i * 100 + ((Date.now() / 70) % 100), y + 20, 40, 2);
      }
    }
  });

  // Grid lines (subtle)
  ctx.strokeStyle = dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
  ctx.lineWidth = 0.5;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * CELL, 0);
    ctx.lineTo(x * CELL, H);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * CELL);
    ctx.lineTo(W, y * CELL);
    ctx.stroke();
  }

  // Draw obstacles (cars, logs, turtles)
  state.obstacles.forEach((obs) => {
    const y = obs.row * CELL;
    const x = obs.x * CELL;
    
    if (obs.type === "car") {
      // Draw car as colored rectangle with emoji
      ctx.fillStyle = obs.row % 2 === 0 ? "#e74c3c" : "#f39c12";
      ctx.fillRect(x, y + 5, obs.width * CELL - 5, CELL - 10);
      ctx.font = `${CELL - 8}px serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(obs.emoji, x + (obs.width * CELL) / 2, y + CELL / 2);
    } else {
      // Draw log/turtle
      ctx.fillStyle = obs.type === "log" ? "#8B4513" : "#228B22";
      ctx.fillRect(x, y + 8, obs.width * CELL - 5, CELL - 16);
      ctx.font = `${CELL - 12}px serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let i = 0; i < obs.width; i++) {
        ctx.fillText(obs.emoji, x + i * CELL + 2, y + CELL / 2);
      }
    }
  });

  // Draw frog
  const { frog } = state;
  const fx = frog.x * CELL + CELL / 2;
  const fy = frog.y * CELL + CELL / 2;
  ctx.font = `${CELL - 4}px serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🐸", fx, fy);
}

// ── Score badge ───────────────────────────────────────────────────────────────

function ScoreBadge({ score, lives }) {
  return (
    <div className="flex items-center gap-4">
      <div
        className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl"
        style={{ background: "var(--fill-tertiary)", minWidth: 68 }}
      >
        <span style={{ fontSize: "1.1rem", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--label-primary)" }}>
          {score}
        </span>
        <span style={{ fontSize: "0.62rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--label-tertiary)" }}>
          Score
        </span>
      </div>
      <div
        className="flex items-center gap-1 px-4 py-2 rounded-2xl"
        style={{ background: "var(--fill-tertiary)" }}
      >
        <span style={{ fontSize: "0.62rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--label-tertiary)", marginRight: 4 }}>
          Lives
        </span>
        {Array(lives).fill(0).map((_, i) => (
          <span key={i} style={{ fontSize: "1rem" }}>❤️</span>
        ))}
      </div>
    </div>
  );
}

// ── Main board ────────────────────────────────────────────────────────────────

export default function FroggerBoard({ dark }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const lastMoveRef = useRef(0);

  const [renderState, setRenderState] = useState(initState);
  const stateRef = useRef(renderState);
  const [best, setBest] = useState(0);

  // ── Animation loop (move obstacles) ─────────────────────────────
  const animate = useCallback((timestamp) => {
    const s = stateRef.current;
    if (s.status !== "playing") return;

    // Move obstacles
    const newObstacles = s.obstacles.map((obs) => {
      const lane = LANES[obs.row];
      if (lane.type === "road" || lane.type === "water") {
        const speed = lane.speed * 0.02;
        const delta = lane.dir === "right" ? speed : -speed;
        let newX = obs.x + delta;
        
        // Wrap around
        if (lane.dir === "right" && newX > COLS) {
          newX = -obs.width;
        } else if (lane.dir === "left" && newX < -obs.width) {
          newX = COLS;
        }
        
        return { ...obs, x: newX };
      }
      return obs;
    });

    // Check if frog is on a log/turtle (moves with it)
    let newFrog = { ...s.frog };
    let onLog = null;
    
    const frogLane = LANES[s.frog.y];
    if (frogLane.type === "water") {
      // Check if frog is on any log/turtle
      const logsInLane = newObstacles.filter(o => o.row === s.frog.y && (o.type === "log" || o.type === "turtle"));
      for (const log of logsInLane) {
        if (s.frog.x >= log.x && s.frog.x < log.x + log.width) {
          onLog = log;
          // Move frog with log
          const speed = frogLane.speed * 0.02;
          const delta = frogLane.dir === "right" ? speed : -speed;
          newFrog.x += delta;
          break;
        }
      }
      
      // If not on a log, frog drowns
      if (!onLog) {
        const died = { ...s, lives: s.lives - 1, frog: { x: Math.floor(COLS / 2), y: ROWS - 1 } };
        if (died.lives <= 0) {
          died.status = "lost";
        }
        stateRef.current = died;
        setRenderState({ ...died });
        setBest((b) => Math.max(b, died.score));
        return;
      }
      
      // Check if frog went off screen while on log
      if (newFrog.x < 0 || newFrog.x >= COLS) {
        const died = { ...s, lives: s.lives - 1, frog: { x: Math.floor(COLS / 2), y: ROWS - 1 } };
        if (died.lives <= 0) {
          died.status = "lost";
        }
        stateRef.current = died;
        setRenderState({ ...died });
        setBest((b) => Math.max(b, died.score));
        return;
      }
    }

    // Check collision with cars
    if (frogLane.type === "road") {
      const carsInLane = newObstacles.filter(o => o.row === s.frog.y && o.type === "car");
      for (const car of carsInLane) {
        if (s.frog.x >= car.x && s.frog.x < car.x + car.width) {
          // Hit by car!
          const died = { ...s, lives: s.lives - 1, frog: { x: Math.floor(COLS / 2), y: ROWS - 1 } };
          if (died.lives <= 0) {
            died.status = "lost";
          }
          stateRef.current = died;
          setRenderState({ ...died });
          setBest((b) => Math.max(b, died.score));
          return;
        }
      }
    }

    const next = {
      ...s,
      obstacles: newObstacles,
      frog: newFrog,
      onLog,
    };
    
    stateRef.current = next;
    setRenderState({ ...next });

    animRef.current = requestAnimationFrame(animate);
  }, []);

  // ── Draw whenever renderState changes ──────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    drawGame(ctx, renderState, dark ?? false);
  }, [renderState, dark]);

  // ── Start / restart ─────────────────────────────────────────────
  const startGame = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const fresh = { ...initState(), status: "playing" };
    stateRef.current = fresh;
    setRenderState(fresh);
    lastMoveRef.current = 0;
    animRef.current = requestAnimationFrame(animate);
  }, [animate]);

  // ── Pause / resume ──────────────────────────────────────────────
  const togglePause = useCallback(() => {
    const s = stateRef.current;
    if (s.status === "playing") {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      const paused = { ...s, status: "paused" };
      stateRef.current = paused;
      setRenderState(paused);
    } else if (s.status === "paused") {
      const resumed = { ...s, status: "playing" };
      stateRef.current = resumed;
      setRenderState(resumed);
      animRef.current = requestAnimationFrame(animate);
    }
  }, [animate]);

  // ── Move frog ───────────────────────────────────────────────────
  const moveFrog = useCallback((dx, dy) => {
    const s = stateRef.current;
    if (s.status !== "playing") return;

    // Prevent too-rapid moves
    const now = Date.now();
    if (now - lastMoveRef.current < 150) return;
    lastMoveRef.current = now;

    const newX = Math.max(0, Math.min(COLS - 1, s.frog.x + dx));
    const newY = Math.max(0, Math.min(ROWS - 1, s.frog.y + dy));
    
    // Score for moving forward
    let newScore = s.score;
    if (dy < 0 && newY < s.frog.y) {
      newScore += 10;
    }
    
    // Check if reached goal
    if (newY === 0) {
      const won = { ...s, score: newScore + 100, status: "won" };
      stateRef.current = won;
      setRenderState({ ...won });
      if (animRef.current) cancelAnimationFrame(animRef.current);
      setBest((b) => Math.max(b, won.score));
      return;
    }

    const next = { ...s, frog: { x: newX, y: newY }, score: newScore };
    stateRef.current = next;
    setRenderState({ ...next });
  }, []);

  // ── Keyboard controls ───────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      const s = stateRef.current;

      // Space = start / pause / resume
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        if (s.status === "idle" || s.status === "lost" || s.status === "won") {
          startGame();
        } else {
          togglePause();
        }
        return;
      }

      if (s.status !== "playing") return;

      const map = {
        ArrowUp: { dx: 0, dy: -1 },
        ArrowDown: { dx: 0, dy: 1 },
        ArrowLeft: { dx: -1, dy: 0 },
        ArrowRight: { dx: 1, dy: 0 },
        w: { dx: 0, dy: -1 },
        s: { dx: 0, dy: 1 },
        a: { dx: -1, dy: 0 },
        d: { dx: 1, dy: 0 },
        W: { dx: 0, dy: -1 },
        S: { dx: 0, dy: 1 },
        A: { dx: -1, dy: 0 },
        D: { dx: 1, dy: 0 },
      };
      const move = map[e.key];
      if (move) {
        e.preventDefault();
        moveFrog(move.dx, move.dy);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [startGame, togglePause, moveFrog]);

  // ── Cleanup on unmount ──────────────────────────────────────────
  useEffect(() => () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
  }, []);

  const status = renderState.status;
  const isActive = status === "playing" || status === "paused";

  // ── Overlay content ─────────────────────────────────────────────
  const overlayContent = () => {
    if (status === "idle") {
      return (
        <div className="flex flex-col items-center gap-4">
          <div style={{ fontSize: 48 }}>🐸</div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
            Frogger
          </h2>
          <p style={{ fontSize: "0.85rem", color: "var(--label-tertiary)", textAlign: "center", maxWidth: 280 }}>
            Help the frog cross the road and river to reach the goal!
          </p>
          <button onClick={startGame} className="btn-primary">
            Start Game
          </button>
          <p style={{ fontSize: "0.72rem", color: "var(--label-quaternary)", letterSpacing: "-0.01em" }}>
            Arrow keys / WASD · Space to pause
          </p>
        </div>
      );
    }
    if (status === "paused") {
      return (
        <div className="flex flex-col items-center gap-4">
          <div style={{ fontSize: 40 }}>⏸️</div>
          <h2 style={{ fontSize: "1.4rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
            Paused
          </h2>
          <button onClick={togglePause} className="btn-primary">
            Resume
          </button>
        </div>
      );
    }
    if (status === "lost") {
      return (
        <div className="flex flex-col items-center gap-4">
          <div
            style={{
              width: 64, height: 64, borderRadius: 18,
              background: "linear-gradient(145deg, #ff453a, #ff3b30)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 28, boxShadow: "0 8px 24px rgba(255,59,48,0.35)",
            }}
          >
            💀
          </div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
            Game Over
          </h2>
          <p style={{ fontSize: "0.9rem", color: "var(--label-tertiary)" }}>
            Score: <strong style={{ color: "var(--label-primary)" }}>{renderState.score}</strong>
          </p>
          <button onClick={startGame} className="btn-primary">
            Try Again
          </button>
        </div>
      );
    }
    if (status === "won") {
      return (
        <div className="flex flex-col items-center gap-4">
          <div
            style={{
              width: 64, height: 64, borderRadius: 18,
              background: "linear-gradient(145deg, #34c759, #30d158)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 28, boxShadow: "0 8px 24px rgba(52,199,89,0.35)",
            }}
          >
            🏆
          </div>
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, letterSpacing: "-0.03em", color: "var(--label-primary)" }}>
            You Win!
          </h2>
          <p style={{ fontSize: "0.9rem", color: "var(--label-tertiary)" }}>
            Score: <strong style={{ color: "var(--label-primary)" }}>{renderState.score}</strong>
          </p>
          <button onClick={startGame} className="btn-primary">
            Play Again
          </button>
        </div>
      );
    }
    return null;
  };

  const overlay = overlayContent();

  return (
    <div className="flex flex-col items-center gap-5 w-full max-w-lg mx-auto">
      {/* Score row */}
      <div className="w-full flex items-center justify-between flex-wrap gap-3">
        <ScoreBadge score={renderState.score} lives={renderState.lives} />
        {best > 0 && (
          <div
            className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-2xl"
            style={{ background: "var(--fill-tertiary)", minWidth: 68 }}
          >
            <span style={{ fontSize: "1.1rem", fontWeight: 700, letterSpacing: "-0.02em", color: "var(--label-primary)" }}>
              {best}
            </span>
            <span style={{ fontSize: "0.62rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--label-tertiary)" }}>
              Best
            </span>
          </div>
        )}
      </div>

      {/* Canvas + overlay wrapper */}
      <div
        style={{
          position: "relative",
          width: COLS * CELL,
          maxWidth: "100%",
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "var(--shadow-lg)",
          border: "0.5px solid var(--separator)",
          touchAction: "none",
        }}
      >
        <canvas
          ref={canvasRef}
          width={COLS * CELL}
          height={ROWS * CELL}
          style={{ display: "block", width: "100%", height: "auto" }}
        />

        {/* Overlay for idle / paused / end states */}
        {overlay && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "rgba(0,0,0,0.55)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
            }}
          >
            <div
              className="spring-pop flex flex-col items-center gap-4 p-7 rounded-3xl"
              style={{
                background: "var(--bg-surface)",
                boxShadow: "var(--shadow-xl)",
                minWidth: 200,
              }}
            >
              {overlay}
            </div>
          </div>
        )}
      </div>

      {/* In-game controls */}
      {isActive && (
        <div className="flex gap-3">
          <button onClick={togglePause} className="btn-ghost">
            {status === "paused" ? "▶ Resume" : "⏸ Pause"}
          </button>
          <button onClick={startGame} className="btn-ghost">
            🔄 Restart
          </button>
        </div>
      )}

      {/* D-pad for mobile */}
      {isActive && (
        <div
          className="flex flex-col items-center gap-1"
          style={{ userSelect: "none" }}
          aria-label="Direction pad"
        >
          {/* Up */}
          <button
            className="btn-outline"
            style={{ width: 48, height: 48, fontSize: "1.1rem", padding: 0 }}
            onClick={() => moveFrog(0, -1)}
          >▲</button>
          <div className="flex gap-1">
            <button
              className="btn-outline"
              style={{ width: 48, height: 48, fontSize: "1.1rem", padding: 0 }}
              onClick={() => moveFrog(-1, 0)}
            >◀</button>
            <div style={{ width: 48, height: 48 }} />
            <button
              className="btn-outline"
              style={{ width: 48, height: 48, fontSize: "1.1rem", padding: 0 }}
              onClick={() => moveFrog(1, 0)}
            >▶</button>
          </div>
          {/* Down */}
          <button
            className="btn-outline"
            style={{ width: 48, height: 48, fontSize: "1.1rem", padding: 0 }}
            onClick={() => moveFrog(0, 1)}
          >▼</button>
        </div>
      )}

      <p
        className="text-center"
        style={{ fontSize: "0.75rem", color: "var(--label-tertiary)", letterSpacing: "-0.01em" }}
      >
        {isActive
          ? "Arrow keys / WASD to move · Space to pause"
          : "Press Space or tap Start to play"}
      </p>
    </div>
  );
}
