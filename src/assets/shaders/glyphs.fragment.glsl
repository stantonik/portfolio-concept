uniform sampler2D map;

varying vec2 vUv;
varying vec4 vColor;

void main() {
    vec4 tex = texture2D(map, vUv);
    gl_FragColor = tex * vColor;
}
