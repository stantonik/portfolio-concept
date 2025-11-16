attribute vec2 instanceOffset;
attribute vec2 instanceScale;
attribute vec4 instanceColor;
attribute vec2 instanceUvOffset;
attribute vec2 instanceUvScale;

varying vec2 vUv;
varying vec4 vColor;

void main() {
    vUv = vec2(1.0 - uv.x, 1.0 - uv.y) * instanceUvScale + instanceUvOffset;
    vColor = instanceColor;
    vec3 pos = position * vec3(instanceScale, 1.0) + vec3(instanceOffset, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
