import { useEffect, useRef, useState } from "react";
import { geoOrthographic, geoPath } from "d3-geo";

const ROTATION_SPEED = 0.009;

export default function GlobeWatermark() {
  const canvasRef = useRef();
  const rotationRef = useRef([0, -30]);
  const countriesRef = useRef([]);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    fetch("/data/countries.geojson")
      .then((r) => r.json())
      .then((d) => { countriesRef.current = d.features; });

    const update = () =>
      setSize({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    if (!size.w) return;

    const canvas = canvasRef.current;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.w * dpr;
    canvas.height = size.h * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    const radius = Math.min(size.w, size.h) * 0.45;
    const projection = geoOrthographic()
      .scale(radius)
      .translate([size.w / 2, size.h / 2])
      .clipAngle(90);
    const pathGen = geoPath(projection, ctx);

    let frameId;
    const draw = () => {
      ctx.clearRect(0, 0, size.w, size.h);
      projection.rotate(rotationRef.current);

      // Ocean
      ctx.beginPath();
      pathGen({ type: "Sphere" });
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      // Countries
      countriesRef.current.forEach((feature) => {
        ctx.beginPath();
        pathGen(feature);
        ctx.fillStyle = "#f8f8f8";
        ctx.fill();
      });

      rotationRef.current = [rotationRef.current[0] + ROTATION_SPEED, rotationRef.current[1]];
      frameId = requestAnimationFrame(draw);
    };

    frameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameId);
  }, [size]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const [lambda, phi] = rotationRef.current;
      const step = 5;
      switch (e.key) {
        case "ArrowLeft":  case "a": case "A":
          rotationRef.current = [lambda - step, phi]; break;
        case "ArrowRight": case "d": case "D":
          rotationRef.current = [lambda + step, phi]; break;
        case "ArrowUp":   case "w": case "W":
          rotationRef.current = [lambda, Math.min(90, phi + step)]; break;
        case "ArrowDown": case "s": case "S":
          rotationRef.current = [lambda, Math.max(-90, phi - step)]; break;
        default: return;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!size.w) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: -1,
        pointerEvents: "none",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ display: "block", width: size.w, height: size.h }}
      />
    </div>
  );
}
