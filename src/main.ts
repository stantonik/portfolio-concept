/*
 * main.ts
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

import "./style.css"

import { Clock, OrthographicCamera, Raycaster, Scene, Vector2, WebGLRenderer } from "three";
import { EffectComposer, RenderPass, ShaderPass, UnrealBloomPass } from "three/examples/jsm/Addons.js";
import type { View } from "./views/View";
import { BitmapFont } from "./core/BitmapFont";
import { Text } from "./components/Text";
import { Router } from "./core/Router";


// --- ThreeJS ---
let width: number = window.innerWidth;
let height: number = window.innerHeight;

const renderer: WebGLRenderer = new WebGLRenderer({ antialias: false });
const camera = new OrthographicCamera(0, width, 0, height, 0.1, 4000);
const clock: Clock = new Clock();
const raycaster = new Raycaster();
const mouse = new Vector2();

const composer = new EffectComposer(renderer);
const bloomPassConfig = { strength: 0.3, radius: 0.5, threshold: 0.55 };
const bloomPass: UnrealBloomPass = new UnrealBloomPass(new Vector2(width, height),
    bloomPassConfig.strength, bloomPassConfig.radius, bloomPassConfig.threshold);

let renderPass: RenderPass = new RenderPass(new Scene(), camera);
const postShaderPass = new ShaderPass({
    uniforms: {
        tDiffuse: { value: null },
        resolution: { value: null },
        time: { value: 0 },
    },
    vertexShader: (await import("./assets/shaders/postprocess.vertex.glsl?raw")).default,
    fragmentShader: (await import("./assets/shaders/postprocess.fragment.glsl?raw")).default,
});

const bmFont = await BitmapFont.create({
    bitmapUrl: (await import("./assets/fonts/default_10x14.png")).default,
    charHeight: 14,
    charWidth: 10,
    charPadding: 2,
    startCharCode: ' '.charCodeAt(0),
    endCharCode: '~'.charCodeAt(0)
});
Text.defaultFont = bmFont;

let currentView: View | null = null;

// --- Functions ---
const onInit = (): void => {
    document.getElementById("app")!.appendChild(renderer.domElement);

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(postShaderPass);

    camera.position.set(0, 0, camera.far / 2);
}

const onResize = (): void => {
    width = window.innerWidth;
    height = window.innerHeight;

    camera.left = 0;
    camera.right = width;
    camera.top = 0;
    camera.bottom = height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
    composer.setSize(width, height);
    bloomPass.setSize(width, height);
    postShaderPass.uniforms.resolution.value = new Vector2(width, height);

    currentView?.resize(width, height);
}

const switchView = (view: View): void => {
    if (view.state === "idle") view.init();
    view.resize(width, height);
    renderPass.scene = view.scene;
    currentView = view;
}

// --- Entry Point ---
onInit();
onResize();

Router.onViewSwitch = switchView;
Router.handleRoute(window.location.pathname);

// --- Running Loop ---
renderer.setAnimationLoop((time: number): void => {
    const delta = clock.getDelta();

    postShaderPass.uniforms.time.value = time * 0.001;
    bloomPass.strength = bloomPassConfig.strength + Math.sin(time * 100.0) * 0.1;
    bloomPass.radius = bloomPassConfig.radius + Math.sin(time * 10.0) * 0.2;

    currentView?.update(delta);

    if (currentView) composer.render();
});

// --- Event Listeners ---  
window.addEventListener("popstate", () => Router.handleRoute(location.pathname));

window.addEventListener("resize", onResize, false);
let lastTouchX: number | null = null;
let lastTouchY: number | null = null;

// Wheel scrolling
window.addEventListener('wheel', (e) => {
    e.preventDefault(); // stop default scrolling
    const dx = e.deltaX;
    const dy = e.deltaY;

    currentView?.onScroll?.(dx, dy);
}, { passive: false });

// Touch scrolling
window.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (e.touches.length === 1) {
        lastTouchX = e.touches[0].clientX;
        lastTouchY = e.touches[0].clientY;
    }
}, { passive: false });

window.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && lastTouchX !== null && lastTouchY !== null) {
        const touch = e.touches[0];
        const dx = lastTouchX - touch.clientX;
        const dy = lastTouchY - touch.clientY;

        currentView?.onScroll?.(dx, dy);

        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;
    }
}, { passive: false });

window.addEventListener('touchend', (_e) => {
    lastTouchX = null;
    lastTouchY = null;
}, { passive: false });

window.addEventListener('touchcancel', (_e) => {
    lastTouchX = null;
    lastTouchY = null;
}, { passive: false });

const updateMousePosition= (e: MouseEvent | Touch): {x: number, y: number} => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const x = mouse.x;
    const y = mouse.y;
    return { x, y };
}

window.addEventListener('mousedown', (e) => {
    if (!currentView) return;

    const {x, y} = updateMousePosition(e);

    raycaster.setFromCamera(mouse, camera);
    currentView?.onMouseDown?.(x, y, raycaster);
});

window.addEventListener('mouseup', (e) => {
    if (!currentView) return;

    const {x, y} = updateMousePosition(e);

    raycaster.setFromCamera(mouse, camera);
    currentView?.onMouseUp?.(x, y, raycaster);
});

window.addEventListener('mousemove', (e) => {
    if (!currentView) return;

    const {x, y} = updateMousePosition(e);

    raycaster.setFromCamera(mouse, camera);
    currentView?.onMouseMove?.(x, y, raycaster);
});
