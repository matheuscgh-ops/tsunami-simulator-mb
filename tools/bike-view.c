// Draws the rider's view of the bicycle (arms, gloves, drop bar, computer) as a transparent picture: src/data/bike-view.webp
// How to run it: tools/README.md
// Distances in cm. x right, y forward, z up; the clamp of the bar is the origin. The scene is a signed distance field, marched ray by ray.
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { return (V){x, y, z}; }
static inline V ad(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sb(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V ml(V a, float k) { return v(a.x * k, a.y * k, a.z * k); }
static inline float dt(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline float ln(V a) { return sqrtf(dt(a, a)); }
static inline V nm(V a) { return ml(a, 1 / ln(a)); }
static inline V cr(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float mx(float a, float b) { return a + 0 > b ? a : b; }
static inline float mn(float a, float b) { return a < b ? a : b; }
static inline float ss(float a, float b, float x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static inline float sm(float a, float b, float k) { float h = mx(k - fabsf(a - b), 0) / k; return mn(a, b) - h * h * k * .25f; }
static inline float hs(float x, float y, float z) { unsigned a = (int)x * 73856093u ^ (int)y * 19349663u ^ (int)z * 83492791u; a = (a ^ (a >> 13)) * 1274126177u; return ((a ^ (a >> 16)) & 0xffffff) / 16777216.f; }
static float ns(V p) { float i = floorf(p.x), j = floorf(p.y), k = floorf(p.z), a = p.x - i, b = p.y - j, c = p.z - k; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); float r = 0;
  for (int q = 0; q < 8; q++) r += hs(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) * ((q & 1) ? a : 1 - a) * ((q >> 1 & 1) ? b : 1 - b) * ((q >> 2) ? c : 1 - c); return r; }
static float Ht; // position along the last cone, 0 to 1
static inline float cone(V p, V a, V b, float r1, float r2) { V d = sb(b, a), q = sb(p, a); Ht = cl(dt(q, d) / dt(d, d), 0, 1); return ln(sb(q, ml(d, Ht))) - r1 - (r2 - r1) * Ht; }
static float ell(V p, V c, V ax, V up, float a, float b, float h) { V q = sb(p, c), s = cr(ax, up); V e = v(dt(q, ax), dt(q, s), dt(q, up)); float k0 = ln(v(e.x / a, e.y / b, e.z / h)), k1 = ln(v(e.x / a / a, e.y / b / b, e.z / h / h)); return k0 * (k0 - 1) / mx(k1, 1e-5f); }
static float box(V q, float a, float b, float c, float r) { V d = v(fabsf(q.x) - a + r, fabsf(q.y) - b + r, fabsf(q.z) - c + r); return ln(v(mx(d.x, 0), mx(d.y, 0), mx(d.z, 0))) + mn(mx(d.x, mx(d.y, d.z)), 0) - r; }
enum { BAR, TAPE, RUBBER, METAL, SKIN, GLOVE, STRIPE, WATCH, SCREEN, CASE, FRAME, SLEEVE, CABLE };
static const V W = {20.6f, 5.2f, 4.7f}, E = {27.5f, -21, -3}, S = {21, -50, 17}; // wrist, elbow, shoulder
typedef struct { float d; int m; float t; } H;
#define U(e, mat) do { float d_ = (e); if (d_ < h.d) { h.d = d_; h.m = mat; h.t = Ht; } } while (0)
static H scene(V p) {
  H h = {1e9, 0, 0}; float left = p.x < 0; V q = p; q.x = fabsf(p.x);
  // drop bar
  { float r = 1.62f - .3f * ss(3, 8, q.x); U(cone(q, v(0, 0, 0), v(17, 0, 0), r, r), BAR); }
  static const V B[] = {{8.5f, 0, 0}, {17, 0, 0}, {20.2f, 1.6f, 0}, {21, 5, -.1f}, {21, 9.5f, -.6f}, {21.2f, 12, -3.2f}, {21.5f, 11.6f, -7}, {21.9f, 8, -10.6f}, {22.3f, 2, -12.4f}, {22.7f, -5, -13.2f}};
  float s0 = 0; for (int i = 0; i < 9; i++) { float L = ln(sb(B[i + 1], B[i])), d = cone(q, B[i], B[i + 1], 1.62f, 1.62f), t = s0 + Ht * L; if (d < 1.2f) { float w = t * .42f + atan2f(p.z, p.y) * .05f; w -= floorf(w); d -= .07f * w - .02f; } if (d < h.d) { h.d = d; h.m = i == 8 && Ht > .97f ? CASE : TAPE; h.t = t; } s0 += L; }
  // hood and lever
  { float d = sm(cone(q, v(21, 8, .4f), v(20.8f, 15, 2), 1.9f, 1.75f), cone(q, v(20.8f, 15, 2), v(20.5f, 18.6f, 5.6f), 1.75f, 1.35f), 2.2f); U(d, RUBBER); U(sm(cone(q, v(20.8f, 17.6f, 2), v(21.3f, 18.6f, -5), .75f, .6f), cone(q, v(21.3f, 18.6f, -5), v(22, 15.5f, -11), .6f, .5f), .6f), METAL); }
  // stem, steerer, top tube
  U(sm(cone(q, v(0, 0, 0), v(0, -9.5f, -.6f), 1.75f, 1.65f), cone(q, v(0, -10.4f, .2f), v(0, -10.4f, -5), 1.95f, 1.95f), 1.4f), FRAME); U(cone(q, v(0, -10.4f, 1.2f), v(0, -10.4f, 1.9f), 1.5f, 1.35f), CASE); U(cone(q, v(0, -10.4f, 2.9f), v(0, -10.4f, 2.95f), .6f, .55f), METAL);
  U(box(sb(q, v(0, 1.3f, 0)), 2.1f, 1.1f, 2, .5f), FRAME); for (int k = -1; k < 2; k += 2) U(cone(q, v(1.2f, 2.2f, k * 1.2f), v(1.2f, 2.7f, k * 1.2f), .38f, .38f), METAL);
  U(cone(q, v(0, -10.4f, -5), v(0, -10.4f, -14), 2.5f, 2.4f), FRAME); U(cone(q, v(0, -12, -8), v(0, -75, -9), 2, 1.9f), FRAME);
  // cables: from under the bar out in a loop and down to the frame
  for (int c = 0; c < 2; c++) { V a = v(4 + c * 1.4f, .8f, -1.4f), b = v(9.5f + c * 1.5f, 11 - c * 2, -9), e = v(8.f + c, -3, -20), g = v(2.4f, -13, -23), o = a; for (int i = 1; i <= 9; i++) { float t = i / 9.f, u = 1 - t; V n = ad(ad(ml(a, u * u * u), ml(b, 3 * u * u * t)), ad(ml(e, 3 * u * t * t), ml(g, t * t * t))); U(cone(q, o, n, .27f, .27f), CABLE); o = n; } }
  // computer on its arm, and the mount of a light at the right
  { V c = sb(p, v(0, 7.2f, 3.6f)); float cs = .93f, sn = .36f; V t = v(c.x, c.y * cs + c.z * sn, c.z * cs - c.y * sn); float d = box(t, 3.5f, 5.3f, .95f, .9f); U(d, d < .02f && t.z > .8f && fabsf(t.x) < 2.75f && t.y > -3.3f && t.y < 3.9f ? SCREEN : CASE); U(cone(p, v(-2.7f, 0, .6f), v(-1.6f, 5.6f, 2.3f), .8f, .7f), CASE); U(cone(p, v(-2.7f, 0, 0), v(-2.4f, 0, 0), 2.1f, 2.1f), CASE);
    U(cone(p, v(8.2f, 0, 0), v(9.2f, 0, 0), 1.95f, 1.95f), CASE); U(box(sb(p, v(8.7f, 1, 2.4f)), 1.1f, 1.7f, .7f, .3f), CASE); }
  // arm, seen as one body of flesh; the wrist, the glove and the sleeve are painted on it with a little thickness
  if (q.x > 9) {
    V ax = nm(sb(E, W)); float f = cone(q, W, E, 2.85f, 4.1f), at = Ht, th;
    f = sm(f, ell(q, ad(W, ml(ax, 17.5f)), ax, nm(v(.35f, 0, 1)), 11.5f, 5.0f, 4.7f), 3); f = sm(f, cone(q, E, S, 4.4f, 5.6f), 3.5f); // forearm muscle, upper arm
    V hd = nm(v(.02f, 1, -.16f)), up = nm(v(-.12f, .16f, 1)), C = v(21.0f, 10.8f, 4.0f); float hand = sm(ell(q, C, hd, up, 5.6f, 4.35f, 2.25f), cone(q, W, v(20.9f, 9.5f, 4.2f), 2.55f, 2.5f), 2.4f);
    hand = sm(hand, cone(q, v(18.2f, 7.8f, 3.4f), v(17.7f, 11.8f, 2.7f), 1.65f, 1.35f), 1.8f); // ball of the thumb
    f = sm(f, hand, 2.6f); float g = 1e9, tip = 0; // fingers: over the outside of the hood and down round it
    static const V K[4] = {{20.9f, 15.2f, 4.5f}, {22.6f, 14.6f, 4.2f}, {24.1f, 13.2f, 3.5f}, {25.0f, 11.3f, 2.6f}}, M[4] = {{22.2f, 18.9f, 2.5f}, {24.3f, 17.6f, 1.9f}, {25.7f, 15.4f, .9f}, {26.1f, 12.8f, 0}}, T[4] = {{22.5f, 20.3f, -.9f}, {23.9f, 18.6f, -1.6f}, {24.6f, 16, -2.2f}, {24.7f, 13.4f, -2.6f}};
    for (int i = 0; i < 4; i++) { float r = i == 3 ? .88f : 1.05f, a = cone(q, K[i], M[i], r + .14f, r), t1 = Ht, b = cone(q, M[i], T[i], r, r * .9f), d = sm(a, b, .5f); if (d < g) { g = d; tip = a < b ? t1 * .5f : .5f + Ht * .5f; } }
    { float a = cone(q, v(17.8f, 11.4f, 2.8f), v(17.9f, 15, 2.6f), 1.3f, 1.12f), t1 = Ht, b = cone(q, v(17.9f, 15, 2.6f), v(18.8f, 17.6f, 2.5f), 1.12f, .98f), d = sm(a, b, .5f); if (d < g) { g = d; tip = a < b ? t1 * .5f : .5f + Ht * .5f; } }
    float along = dt(sb(q, W), ax); int m = SKIN; th = sm(f, g, .7f); if (f < 1.5f || g < 1.5f) { int gl = along < 1.2f && (f <= g || tip < .36f); if (gl) { m = GLOVE; V w = sb(q, C); float y = dt(w, hd), x = w.x + .5f; th -= .16f; for (int k = 0; k < 2; k++) { float cx = x - 1.2f + k * 2.2f - .07f * y * y * .6f; if (fabsf(cx) < .28f && y > -2.4f && y < 2.6f && q.z > 4.6f) m = STRIPE; } th += .07f * expf(-powf((along - .6f) / .25f, 2)); }
      else if (left && along > 3 && along < 6) { th -= .28f; m = WATCH; } }
    if (left && along > 1 && along < 8) { V c = ad(ad(W, ml(ax, 4.5f)), v(.2f, .5f, 3.2f)); V o = sb(q, c), n = nm(v(-.05f, .25f, 1)); float hgt = dt(o, n), rad = ln(sb(o, ml(n, hgt))), d = mx(rad - 2.25f, fabsf(hgt) - .55f); if (d - .1f < th) { h.t = rad; if (d - .1f < h.d) { h.d = d - .1f; h.m = rad < 1.8f && hgt > .4f ? CASE : WATCH; } } }
    float el = dt(sb(q, E), nm(sb(S, E))); if (el > 6 && q.y < -16) { th -= .35f; m = SLEEVE; } if (th < h.d) { h.d = th; h.m = m; h.t = along; }
  }
  return h;
}
static float bump(V p, int m, float t) { // small relief that the light catches
  if (m == GLOVE) return .05f * (ns(ml(p, 5.5f)) + .6f * sinf(p.x * 9) * sinf(p.y * 9)); if (m == SKIN) return .016f * ns(ml(p, 3.2f)) + .012f * ns(ml(p, 9)) + .05f * ns(ml(p, .45f)); if (m == SLEEVE) return .22f * ns(ml(p, .55f)) + .02f * ns(ml(p, 7)); if (m == RUBBER) return .035f * (sinf(p.y * 7) * sinf(p.x * 7) > .3f); if (m == TAPE) return .03f * ns(ml(p, 6)); return 0; }
static V normal(V p, int m, float t) { float e = .035f; V n = v(0, 0, 0); for (int i = 0; i < 4; i++) { V k = v(i & 1 ? 1 : -1, i & 2 ? 1 : -1, (i == 0 || i == 3) ? 1 : -1); V q = ad(p, ml(k, e)); n = ad(n, ml(k, scene(q).d - bump(q, m, t))); } return nm(n); }
int main(int c, char **a) {
  float sc = c > 2 ? atof(a[2]) : 1; int Wd = 1900 * sc, Hd = 1300 * sc, AA = c > 3 ? atoi(a[3]) : 3; float F = 840 * sc, cx = Wd / 2.f, cy = 20 * sc; // the picture starts just below the middle of the photograph
  float P = 22 * M_PI / 180; V eye = v(0, -47, 38), fw = v(0, cosf(P), -sinf(P)), upv = v(0, sinf(P), cosf(P)), sun = nm(v(-.45f, .62f, .72f)); unsigned char *o = calloc(Wd * Hd, 4);
  #pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < Hd; y++) for (int x = 0; x < Wd; x++) { float R = 0, G = 0, B = 0, A = 0; for (int s = 0; s < AA * AA; s++) {
    float u = (x + (s % AA + .5f) / AA - cx) / F, w = -(y + (s / AA + .5f) / AA - cy) / F; V d = nm(ad(ad(fw, ml(upv, w)), v(u, 0, 0))); float t = 14; H h; int hit = 0; for (int i = 0; i < 130 && t < 110; i++) { h = scene(ad(eye, ml(d, t))); if (h.d < .012f) { hit = 1; break; } t += h.d * .8f; } if (!hit) continue;
    V p = ad(eye, ml(d, t)), n = normal(p, h.m, h.t); float sh = 1, k = .35f; for (int i = 0; i < 40 && k < 34; i++) { float q = scene(ad(p, ml(sun, k))).d; sh = mn(sh, 9 * q / k); if (sh < .01f) break; k += cl(q, .15f, 3); } sh = cl(sh, 0, 1);
    float ao = 1; for (int i = 1; i < 5; i++) { float r = i * .75f; ao -= mx(0, r - scene(ad(p, ml(n, r))).d) * .20f / (r + .3f); } ao = cl(ao, .15f, 1);
    V al; float gl = .1f, sp = 20; switch (h.m) {
      case BAR: al = v(.030f, .031f, .034f); gl = .5f; sp = 60; break; case TAPE: al = v(.028f, .028f, .030f); gl = .16f; sp = 14; { float w2 = h.t * .42f; w2 -= floorf(w2); al = ml(al, .55f + .6f * ss(0, .12f, w2)); } break; case RUBBER: al = v(.032f, .032f, .035f); gl = .22f; sp = 18; break; case METAL: al = v(.16f, .165f, .175f); gl = .9f; sp = 50; break;
      case SKIN: { float r = ns(ml(p, .8f)), f = ns(ml(p, 7)); al = v(.40f, .185f, .095f); al = ml(al, .88f + .16f * r + .10f * f); al.x *= 1.03f; break; }
      case GLOVE: al = ml(v(.030f, .028f, .030f), .7f + .7f * ns(ml(p, 6))); gl = .05f; break; case STRIPE: al = v(.55f, .55f, .54f); break; case WATCH: al = v(.022f, .023f, .024f); gl = .3f; sp = 30; if (h.t > 3 && h.t < 6) { float r = p.y * 1.3f; r -= floorf(r); al = ml(al, .6f + .6f * ss(.0f, .2f, r)); } break;
      case SCREEN: al = v(.30f, .33f, .31f); gl = .35f; sp = 90; break; case CASE: al = v(.020f, .020f, .022f); gl = .5f; sp = 70; break; case FRAME: al = v(.016f, .017f, .020f); gl = .8f; sp = 80; break; case SLEEVE: al = ml(v(.030f, .031f, .038f), .8f + .4f * ns(ml(p, 5))); gl = .04f; break; default: al = v(.018f, .018f, .02f); gl = .45f; sp = 40; }
    float nl = dt(n, sun), dif = mx(nl, 0) * sh; V hv = nm(sb(sun, d)); float spc = powf(mx(dt(n, hv), 0), sp) * sh * gl, fr = powf(1 - mx(0, -dt(n, d)), 4), sky = .5f + .5f * n.z; V li = v(2.9f * dif + .62f * sky * ao + .10f * ao, 2.55f * dif + .70f * sky * ao + .09f * ao, 2.0f * dif + .86f * sky * ao + .08f * ao);
    if (h.m == SKIN) { float wr = mx(0, (nl + .35f) / 1.35f) * (.35f + .65f * sh) - dif; wr = mx(wr, 0); li.x += 1.25f * wr; li.y += .55f * wr; li.z += .30f * wr; float sk = powf(mx(dt(n, hv), 0), 16) * sh * .05f + fr * .10f * ao; spc = sk; }
    float rf = spc * 2 + fr * ao * (h.m == GLOVE || h.m == SLEEVE ? .05f : h.m == SKIN ? 0 : .22f); float r = al.x * li.x + rf, g = al.y * li.y + rf * .96f, b = al.z * li.z + rf * .92f; R += r / (r * .45f + 1) * 1.2f; G += g / (g * .45f + 1) * 1.2f; B += b / (b * .45f + 1) * 1.2f; A++; }
    if (A) { unsigned char *q = o + 4 * (y * Wd + x); float *c3[3] = {&R, &G, &B}; for (int i = 0; i < 3; i++) q[i] = 255 * powf(cl(*c3[i] / A, 0, 1), 1 / 2.2f) + .5f; q[3] = 255 * A / (AA * AA) + .5f; } }
  FILE *f = fopen(a[1], "wb"); fwrite(o, 4, Wd * Hd, f); fclose(f); fprintf(stderr, "%d %d\n", Wd, Hd); return 0; }
