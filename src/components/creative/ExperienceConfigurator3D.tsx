import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type MaterialKey = "obsidian" | "titanium" | "copper" | "ivory";
type LightingKey = "vermilion" | "mineral" | "gallery";

interface MaterialPreset {
  id: MaterialKey;
  label: string;
  swatch: string;
  color: number;
  roughness: number;
  metalness: number;
  emissive: number;
  emissiveIntensity: number;
  desc: string;
}

const MATERIALS: MaterialPreset[] = [
  {
    id: "obsidian",
    label: "Obsidiana Ahumada",
    swatch: "#1e1b1b",
    color: 0x1e1a1a,
    roughness: 0.16,
    metalness: 0.78,
    emissive: 0x2a0b05,
    emissiveIntensity: 0.28,
    desc: "Acabado oscuro especular con reflejos cálidos de estudio."
  },
  {
    id: "titanium",
    label: "Titanio Cepillado",
    swatch: "#9ba3ab",
    color: 0xa6aeb8,
    roughness: 0.3,
    metalness: 0.92,
    emissive: 0x0b121a,
    emissiveIntensity: 0.12,
    desc: "Superficie metálica industrial de alta precisión y reflejo limpio."
  },
  {
    id: "copper",
    label: "Cobre Bermellón",
    swatch: "#d94f26",
    color: 0xd94f26,
    roughness: 0.24,
    metalness: 0.86,
    emissive: 0x441104,
    emissiveIntensity: 0.22,
    desc: "Acento escultórico emblemático de la identidad ENIX 3.0."
  },
  {
    id: "ivory",
    label: "Cerámica Marfil",
    swatch: "#ebe4d8",
    color: 0xede6da,
    roughness: 0.42,
    metalness: 0.12,
    emissive: 0x1a1510,
    emissiveIntensity: 0.08,
    desc: "Satinado mineral travertino inspirado en arquitectura editorial."
  }
];

const LIGHTING: Record<
  LightingKey,
  { label: string; keyColor: number; fillColor: number; rimColor: number; bgHex: string }
> = {
  vermilion: {
    label: "Estudio Bermellón",
    keyColor: 0xffc6a3,
    fillColor: 0xe8451e,
    rimColor: 0xfff0e4,
    bgHex: "radial-gradient(circle at 55% 40%, #31120a 0%, #0b0a0a 72%)"
  },
  mineral: {
    label: "Mineral Frío",
    keyColor: 0xdbeafe,
    fillColor: 0x3b82f6,
    rimColor: 0x93c5fd,
    bgHex: "radial-gradient(circle at 55% 40%, #0e1d2b 0%, #090a0c 72%)"
  },
  gallery: {
    label: "Galería Editorial",
    keyColor: 0xfff8ef,
    fillColor: 0xbca693,
    rimColor: 0xf6bf9a,
    bgHex: "radial-gradient(circle at 55% 40%, #24201c 0%, #0a0909 72%)"
  }
};

/**
 * Generates a custom procedural parametric twisted architectural ribbon (NOT a cube/sphere/torus).
 */
function buildArchitecturalRibbonGeometry(twist: number): THREE.BufferGeometry {
  const uSegs = 136;
  const vSegs = 28;
  const positions: number[] = [];
  const indices: number[] = [];

  const R = 1.48;
  const halfWidth = 0.56;

  for (let i = 0; i <= uSegs; i++) {
    const u = (i / uSegs) * Math.PI * 2;
    const twistAngle = u * (1.5 + twist * 0.5);
    const waveR = R + Math.sin(u * 3) * 0.16 * twist;

    const cosU = Math.cos(u);
    const sinU = Math.sin(u);
    const cosT = Math.cos(twistAngle);
    const sinT = Math.sin(twistAngle);

    for (let j = 0; j <= vSegs; j++) {
      const vNorm = j / vSegs; // 0..1
      const v = (vNorm - 0.5) * 2 * halfWidth;
      // Subtle architectural fluting across the ribbon profile
      const flute = Math.sin(vNorm * Math.PI * 6) * 0.032;

      const localR = waveR + v * cosT + flute * sinT;
      const x = localR * cosU;
      const z = localR * sinU;
      const y = v * sinT + Math.cos(u * 2) * 0.24 * twist + flute * cosT;

      positions.push(x, y, z);
    }
  }

  const row = vSegs + 1;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export default function ExperienceConfigurator3D() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [materialKey, setMaterialKey] = useState<MaterialKey>("copper");
  const [lightingKey, setLightingKey] = useState<LightingKey>("vermilion");
  const [twist, setTwist] = useState<number>(1.0);
  const [webglReady, setWebglReady] = useState(true);

  const stateRef = useRef({ materialKey, lightingKey, twist });
  stateRef.current = { materialKey, lightingKey, twist };

  const sceneHandlesRef = useRef<{
    mesh?: THREE.Mesh;
    material?: THREE.MeshStandardMaterial;
    keyLight?: THREE.DirectionalLight;
    fillLight?: THREE.PointLight;
    rimLight?: THREE.DirectionalLight;
  }>({});

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebglReady(false);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 0.4, 5.2);

    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const lightPreset = LIGHTING[stateRef.current.lightingKey];
    const keyLight = new THREE.DirectionalLight(lightPreset.keyColor, 2.3);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(lightPreset.fillColor, 5.5, 16);
    fillLight.position.set(-4, -2, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(lightPreset.rimColor, 1.5);
    rimLight.position.set(-3, 4, -5);
    scene.add(rimLight);

    const matPreset = MATERIALS.find((m) => m.id === stateRef.current.materialKey) || MATERIALS[2];
    const material = new THREE.MeshStandardMaterial({
      color: matPreset.color,
      roughness: matPreset.roughness,
      metalness: matPreset.metalness,
      emissive: matPreset.emissive,
      emissiveIntensity: matPreset.emissiveIntensity,
      side: THREE.DoubleSide
    });

    const geometry = buildArchitecturalRibbonGeometry(stateRef.current.twist);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.set(0.45, 0.3, 0.15);
    scene.add(mesh);

    sceneHandlesRef.current = { mesh, material, keyLight, fillLight, rimLight };

    // Smooth pointer orbit drag
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let targetRotY = 0.3;
    let targetRotX = 0.45;

    const dom = renderer.domElement;
    dom.style.cursor = "grab";

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      dom.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      targetRotY += dx * 0.008;
      targetRotX = Math.max(-1.2, Math.min(1.2, targetRotX + dy * 0.008));
    };
    const onUp = () => {
      isDragging = false;
      dom.style.cursor = "grab";
    };

    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let visible = true;
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    let lastTime = performance.now();
    const renderLoop = () => {
      rafId = requestAnimationFrame(renderLoop);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!visible) return;
      if (!reducedMotion && !isDragging) {
        targetRotY += dt * 0.28;
      }
      mesh.rotation.y += (targetRotY - mesh.rotation.y) * 0.08;
      mesh.rotation.x += (targetRotX - mesh.rotation.x) * 0.08;
      renderer.render(scene, camera);
    };

    renderLoop();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", onResize);
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      mesh.geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  // Update material smoothly
  useEffect(() => {
    const mat = sceneHandlesRef.current.material;
    if (!mat) return;
    const preset = MATERIALS.find((m) => m.id === materialKey);
    if (!preset) return;
    mat.color.setHex(preset.color);
    mat.roughness = preset.roughness;
    mat.metalness = preset.metalness;
    mat.emissive.setHex(preset.emissive);
    mat.emissiveIntensity = preset.emissiveIntensity;
    mat.needsUpdate = true;
  }, [materialKey]);

  // Update lighting smoothly
  useEffect(() => {
    const { keyLight, fillLight, rimLight } = sceneHandlesRef.current;
    const preset = LIGHTING[lightingKey];
    if (keyLight) keyLight.color.setHex(preset.keyColor);
    if (fillLight) fillLight.color.setHex(preset.fillColor);
    if (rimLight) rimLight.color.setHex(preset.rimColor);
  }, [lightingKey]);

  // Update parametric geometry twist cleanly with old geometry disposal
  useEffect(() => {
    const mesh = sceneHandlesRef.current.mesh;
    if (!mesh) return;
    const prevGeo = mesh.geometry;
    mesh.geometry = buildArchitecturalRibbonGeometry(twist);
    prevGeo.dispose();
  }, [twist]);

  const activeMaterial = MATERIALS.find((m) => m.id === materialKey) || MATERIALS[2];
  const activeLighting = LIGHTING[lightingKey];

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))",
        gap: "1.5rem",
        alignItems: "stretch"
      }}
    >
      {/* Interactive 3D Viewport */}
      <div
        style={{
          position: "relative",
          minHeight: 440,
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.16)",
          background: activeLighting.bgHex,
          transition: "background 300ms ease"
        }}
      >
        {webglReady ? (
          <div ref={mountRef} style={{ width: "100%", height: "100%", minHeight: 440 }} />
        ) : (
          <img
            src="/assets/plates/plate-experiences.webp"
            width={1600}
            height={893}
            decoding="async"
            alt="Escultura interactiva ENIX Experiences (fallback sin WebGL)"
            style={{ width: "100%", height: "100%", objectFit: "cover", minHeight: 440 }}
          />
        )}

        <div
          style={{
            position: "absolute",
            top: "1rem",
            left: "1rem",
            right: "1rem",
            display: "flex",
            flexWrap: "wrap",
            gap: "0.45rem",
            justifyContent: "space-between",
            alignItems: "center",
            pointerEvents: "none"
          }}
        >
          <span className="lc-chip-pill">REAL-TIME WEBGL · PARAMETRIC RIBBON</span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.68rem", color: "rgba(255,255,255,0.68)" }}>
            ARRASTRA PARA ROTAR
          </span>
        </div>

        <div
          style={{
            position: "absolute",
            left: "1rem",
            bottom: "1rem",
            padding: "0.55rem 0.85rem",
            borderRadius: 10,
            background: "rgba(9,8,8,0.72)",
            backdropFilter: "blur(10px)",
            border: "1px solid rgba(255,255,255,0.14)",
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            color: "#f6bf9a",
            pointerEvents: "none"
          }}
        >
          {activeMaterial.label.toUpperCase()} · {activeLighting.label.toUpperCase()} · TORSIÓN {twist.toFixed(1)}x
        </div>
      </div>

      {/* Tactile Studio Controls Panel */}
      <div
        className="lc-glass-panel"
        style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1.45rem" }}
      >
        <div style={{ display: "grid", gap: "1.35rem" }}>
          <div>
            <span className="lc-mono-tag">CONFIGURADOR ESCULTÓRICO EN TIEMPO REAL</span>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.55rem", marginTop: "0.5rem", color: "#fff" }}>
              Superficie paramétrica, materiales PBR y luz de estudio
            </h3>
            <p style={{ marginTop: "0.5rem", fontSize: "0.94rem", color: "rgba(255,255,255,0.78)", lineHeight: 1.55 }}>
              {activeMaterial.desc}
            </p>
          </div>

          {/* Material Swatches */}
          <div>
            <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>MATERIAL PBR</span>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.55rem", marginTop: "0.65rem" }}>
              {MATERIALS.map((mat) => {
                const active = mat.id === materialKey;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => setMaterialKey(mat.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.65rem",
                      padding: "0.68rem 0.85rem",
                      borderRadius: 10,
                      border: active ? "1px solid #e8451e" : "1px solid rgba(255,255,255,0.14)",
                      background: active ? "rgba(232,69,30,0.18)" : "rgba(255,255,255,0.03)",
                      color: "#fff",
                      fontSize: "0.84rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      textAlign: "left"
                    }}
                  >
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        background: mat.swatch,
                        border: "1px solid rgba(255,255,255,0.35)",
                        flexShrink: 0
                      }}
                    />
                    <span>{mat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Lighting Moods */}
          <div>
            <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>ILUMINACIÓN DE ESTUDIO</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.65rem" }}>
              {(Object.keys(LIGHTING) as LightingKey[]).map((key) => {
                const active = key === lightingKey;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setLightingKey(key)}
                    style={{
                      padding: "0.55rem 0.9rem",
                      borderRadius: 999,
                      border: active ? "1px solid #f6bf9a" : "1px solid rgba(255,255,255,0.16)",
                      background: active ? "rgba(246,191,154,0.16)" : "transparent",
                      color: active ? "#fff" : "rgba(255,255,255,0.74)",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer"
                    }}
                  >
                    {LIGHTING[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Parametric Torsion Control */}
          <label style={{ display: "grid", gap: "0.5rem" }}>
            <span style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", color: "rgba(255,255,255,0.82)" }}>
              <span className="lc-mono-tag" style={{ fontSize: "0.68rem" }}>CURVATURA PARAMÉTRICA</span>
              <strong style={{ fontFamily: "var(--font-mono)", color: "#f6bf9a" }}>{twist.toFixed(1)}x</strong>
            </span>
            <input
              type="range"
              min={0.4}
              max={2.2}
              step={0.1}
              value={twist}
              onChange={(e) => setTwist(Number(e.target.value))}
              style={{ accentColor: "#e8451e" }}
            />
          </label>
        </div>

        <p style={{ margin: 0, fontSize: "0.8rem", color: "rgba(255,255,255,0.6)", borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "0.9rem" }}>
          Geometría procedural calculada en navegador · DPR adaptativo · pausa automática fuera de viewport · respeta{" "}
          <code>prefers-reduced-motion</code>.
        </p>
      </div>
    </div>
  );
}
