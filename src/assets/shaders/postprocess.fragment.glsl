/*
 * postprocess.fragment.glsl
 * Copyright (C) 2025 stantonik <stantonik@stantonik-mba.local>
 *
 * Distributed under terms of the MIT license.
 */

uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float time;
varying vec2 vUv;

vec2 curvature = vec2(3.0, 3.0);

// Simple pseudo-random noise function
float rand(vec2 co){
    return fract(sin(dot(co.xy, vec2(12.9898,78.233))) * 43758.5453);
}

// Barrel distortion
vec2 barrelDistort(vec2 uv, vec2 curvature) {
    // Map to [-1,1]
    uv = uv * 2.0 - 1.0;

    // Pre-scale to compensate for shrinkage
    float scale = 1.0 / (1.0 + 0.5 * (curvature.x + curvature.y));
    uv *= scale;

    // Apply non-uniform distortion
    float x2 = uv.x * uv.x;
    float y2 = uv.y * uv.y;
    uv.x *= 1.0 + curvature.x * (x2 + 0.5 * y2);
    uv.y *= 1.0 + curvature.y * (y2 + 0.5 * x2);

    // Map back to [0,1]
    return uv * 0.5 + 0.5;
}

vec2 curveRemapUV(vec2 uv)
{
    uv = uv * 2.0 - 1.0;
    
    vec2 offset = abs(uv.yx) / vec2(curvature.x, curvature.y);
    
    uv = uv + uv * offset * offset;
    uv = uv * 0.5 + 0.5;
    
    return uv;
}

vec4 vignetteIntensity(vec2 uv, vec2 resolution, float opacity)
{
    float intensity = uv.x * uv.y * (1.0 - uv.x) * (1.0 - uv.y);
    
    return vec4(vec3(clamp(pow((resolution.x / 4.0) * intensity, opacity), 0.0, 1.0)), 1.0);
}


// Vignette
float vignette(vec2 uv){
    vec2 center = vec2(0.5);
    float dist = distance(uv, center);
    return smoothstep(0.8, 0.1, dist);
}

// Center glow
float centerGlow(vec2 uv) {
    vec2 center = vec2(0.5);
    float dist = distance(uv, center);
    return 1.0 + 0.4 * smoothstep(0.5, 0.0, dist);
}

// Scanlines
float scanline(vec2 uv){
    float line = sin((uv.y) * resolution.y * 3.1415);
    return 0.85 + 0.15 * line;
}

// Get a pseudo-random integer per period
float randFloat(float seed){
    return fract(sin(seed * 12.9898) * 43758.5453);
}

vec2 horizontalMultipleLines(vec2 uv, float time, float amplitude, float width, float speed, float minDelay, float maxDelay){
    for(int i = 0; i < 4; i++){
        // Random start time offset per line
        float startOffset = randFloat(float(i)) * maxDelay;

        // Only show the line if enough time has passed
        if(time >= startOffset){
            // Time since this line started
            float localTime = time - startOffset;

            // Line moving downward
            float lineIndex = mod(localTime * speed, resolution.y);

            // Distance from the current line
            float dist = abs(uv.y * resolution.y - lineIndex);

            if(dist < width){
                // Circular falloff
                float falloff = 0.5 * (cos(dist / width * 3.14159265) + 1.0);

                // Apply horizontal shift
                uv.x += amplitude * falloff / resolution.x;

                // Wrap uv.x to [0,1]
                uv.x = mod(uv.x, 1.0);
            }
        }
    }
    return uv;
}

void main(){
    // vec2 uv = barrelDistort(vUv, curvature);
    vec2 remapUV = curveRemapUV(vUv);
    // Moving horizontal line with fixed shift
    vec2 uv = horizontalMultipleLines(remapUV, time, 3.0, 9.0, 20.0, 5.0, 30.0);

    vec4 color = vec4(0.0);
    if(uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0){
        vec2 offset = vec2(0.001, 0.0);
        float r = texture2D(tDiffuse, uv + offset).r;
        float g = texture2D(tDiffuse, uv).g;
        float b = texture2D(tDiffuse, uv - offset).b;
        color = vec4(r, g, b, 1.0);
    }

    // float v = vignette(vUv);
    float s = scanline(vUv);
    float n = (rand(vUv * resolution.xy + time) - 0.5) * 0.05;
    float glow = centerGlow(vUv);

    color *= vignetteIntensity(remapUV, resolution, 1.0);
    // color.rgb *= v * s;
    color.rgb *= s;
    color.rgb += n;
    color.rgb *= glow;
    color.rgb *= 1.5;
    // Green tint
    color.r *= 0.8;
    color.g *= 0.9;
    color.b *= 0.8;

    gl_FragColor = color;
}
