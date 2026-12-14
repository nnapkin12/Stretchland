#version 300 es
// Quality stretch: bicubic, plus mild sharpening. 15 texture reads per pixel.
// stretch.lua fills in these three numbers when stretch turns on. Leave them as they are.
#define TARGET_W 2560 // monitor width
#define TARGET_H 1440 // monitor height
#define SRC_W    1920 // window width
precision highp float;
in vec2 v_texcoord;
uniform sampler2D tex;
layout(location = 0) out vec4 fragColor;

// 0.0 to 1.0. Above about 0.5 you get white halos around edges.
const float SHARPNESS = 0.3;

const float SRC = float(SRC_W);
const float TEX_W = float(TARGET_W);

vec3 fetchX(float x, float y) {
    return texture(tex, vec2(clamp(x, 0.5, SRC - 0.5) / TEX_W, y)).rgb;
}

// Catmull-Rom in 3 reads instead of 4.
vec3 catmullRom(float gx, float y) {
    float p = gx - 0.5;
    float i = floor(p);
    float t = p - i;
    float t2 = t * t, t3 = t2 * t;
    float w0 = -0.5 * t3 + t2 - 0.5 * t;
    float w1 =  1.5 * t3 - 2.5 * t2 + 1.0;
    float w2 = -1.5 * t3 + 2.0 * t2 + 0.5 * t;
    float w3 =  0.5 * t3 - 0.5 * t2;
    float w12 = w1 + w2;
    vec3 c = fetchX(i - 0.5, y) * w0
           + fetchX(i + 0.5 + w2 / w12, y) * w12
           + fetchX(i + 2.5, y) * w3;
    return clamp(c, 0.0, 1.0);
}

void main() {
    // Screen shaders run on every monitor. Leave the others alone.
    ivec2 size = textureSize(tex, 0);
    if (size.x != TARGET_W || size.y != TARGET_H) {
        fragColor = texture(tex, v_texcoord);
        return;
    }
    float gx = v_texcoord.x * SRC;
    float dy = 1.0 / float(TARGET_H);
    float y  = v_texcoord.y;
    vec3 c = catmullRom(gx, y);
    vec3 l = catmullRom(gx - 1.0, y);
    vec3 r = catmullRom(gx + 1.0, y);
    vec3 u = catmullRom(gx, clamp(y - dy, 0.5 * dy, 1.0 - 0.5 * dy));
    vec3 d = catmullRom(gx, clamp(y + dy, 0.5 * dy, 1.0 - 0.5 * dy));

    vec3 mn = min(c, min(min(l, r), min(u, d)));
    vec3 mx = max(c, max(max(l, r), max(u, d)));
    vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-5)), 0.0, 1.0));
    vec3 w = amp * (-1.0 / mix(8.0, 5.0, SHARPNESS));
    vec3 col = (c + (l + r + u + d) * w) / (1.0 + 4.0 * w);
    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
