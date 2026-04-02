import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import EffectsCanvas from './EffectsCanvas';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 13], [13, 17], [17, 0],
  [9, 10], [10, 11], [11, 12],
  [13, 14], [14, 15], [15, 16],
  [17, 18], [18, 19], [19, 20]
];

function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const boxRef = useRef<[number, number, number, number]>([0, 0, 0, 0]);
  const lastClapTimeRef = useRef<number>(0);
  
  const [videoReady, setVideoReady] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);
  const [effectIndex, setEffectIndex] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 }
        });
        if (videoRef.current && active) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current) {
              void videoRef.current.play();
              setVideoEl(videoRef.current);
              setVideoReady(true);
            }
          };
        }

        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2,
        });

        if (active) {
          landmarkerRef.current = landmarker;
          setModelsReady(true);
        }
      } catch (err: any) {
        if (active) setErrorMsg(err.message || "Failed to initialize camera or models");
      }
    }

    init();

    return () => {
      active = false;
      landmarkerRef.current?.close();
      landmarkerRef.current = null;
      if (videoRef.current && videoRef.current.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!videoReady || !modelsReady) return;
    let reqId: number;

    const loop = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || !landmarkerRef.current) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (video.currentTime > 0) {
        const results = landmarkerRef.current.detectForVideo(video, performance.now());
        
        if (results.landmarks) {
          for (const landmarks of results.landmarks) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
            ctx.lineWidth = 2;
            for (const [start, end] of HAND_CONNECTIONS) {
              const p1 = landmarks[start];
              const p2 = landmarks[end];
              ctx.beginPath();
              ctx.moveTo((1 - p1.x) * canvas.width, p1.y * canvas.height);
              ctx.lineTo((1 - p2.x) * canvas.width, p2.y * canvas.height);
              ctx.stroke();
            }

            ctx.fillStyle = "#ffffff";
            for (const p of landmarks) {
              ctx.beginPath();
              ctx.arc((1 - p.x) * canvas.width, p.y * canvas.height, 3, 0, 2 * Math.PI);
              ctx.fill();
            }
          }

          if (results.landmarks.length === 2) {
            const h1 = results.landmarks[0][9];
            const h2 = results.landmarks[1][9];
            
            const dx = (1 - h1.x) - (1 - h2.x);
            const dy = h1.y - h2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 0.1) {
              boxRef.current = [0, 0, 0, 0];
              const now = performance.now();
              if (now - lastClapTimeRef.current > 1000) {
                setEffectIndex(prev => (prev + 1) % 6);
                lastClapTimeRef.current = now;
              }
            } else {
              const cx = ((1 - h1.x) + (1 - h2.x)) / 2;
              const cy = (h1.y + h2.y) / 2;
              const width = dist * 1.2;
              const height = width * 0.8;
              
              boxRef.current = [
                Math.max(0, cx - width / 2),
                Math.max(0, cy - height / 2),
                Math.min(1, cx + width / 2),
                Math.min(1, cy + height / 2)
              ];
            }
          } else {
            boxRef.current = [0, 0, 0, 0];
          }
        } else {
          boxRef.current = [0, 0, 0, 0];
        }
      }

      reqId = requestAnimationFrame(loop);
    };

    reqId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(reqId);
    };
  }, [videoReady, modelsReady]);

  const showLoading = !videoReady || !modelsReady;

  if (errorMsg) {
    return (
      <div className="w-full h-full bg-zinc-950 flex flex-col items-center justify-center text-red-500 p-4">
        <svg className="w-12 h-12 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <p className="text-xl mb-4 text-center">{errorMsg}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
        >
          Reload Page
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-zinc-950 overflow-hidden">
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        style={{ display: 'none' }}
      />
      
      <div className="absolute inset-0 z-0">
        <Canvas orthographic camera={{ position: [0, 0, 1], zoom: 1 }}>
          <EffectsCanvas video={videoEl} boxRef={boxRef} effectIndex={effectIndex} />
        </Canvas>
      </div>

      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-10 pointer-events-none"
      />

      {showLoading && (
        <div className="absolute inset-0 z-20 bg-zinc-950 flex flex-col items-center justify-center text-white">
          <div className="w-12 h-12 border-4 border-zinc-700 border-t-white rounded-full animate-spin mb-4" />
          <p>{!videoReady ? "Waiting for Camera..." : "Loading AI Models..."}</p>
        </div>
      )}
    </div>
  );
}

export default App;
