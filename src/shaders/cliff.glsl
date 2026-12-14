/* ============================ HERO ============================ */
const float HOR = 381.5, FOC = 1430., CXI = 672., PD = .107, KP = 112.;
const vec2 IMGS = vec2(1344., 756.);
vec2 TUV(vec2 q){ return q / IMGS; }
vec2 seaW(vec2 q){ float z = FOC / max(q.y - HOR, .4); return vec2((q.x - CXI) * z / FOC, z); }
void ripG(vec2 w, out vec2 g){                          // gợn do chạm (trên mặt phẳng biển)
  g = vec2(0.);
  for (int i = 0; i < 16 + uZ; i++){
    if (i >= uRipN) break;
    vec4 R = uRip[i];
    float a = uRT - R.z;
    if (a <= 0. || a > 5.) continue;
    vec2 d = w - R.xy; float r = length(d) + 1e-4;
    float x = r - a * .35, wd = .035 + .07 * a;
    if (abs(x) > 3. * wd) continue;
    float kk = 62. / (1. + .5 * a), e = R.w * exp(-x * x / (wd * wd)) * exp(-a * .9) / sqrt(1. + 4. * r), ph = kk * x;
    g += e * (-2. * x / (wd * wd) * cos(ph) - kk * sin(ph)) * d / r;
  }
}
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + 1.), f.x), f.y);
}
// ---- hoàng hôn. Đơn vị thế giới = độ cao máy quay trên mặt biển (~30 m); máy quay nhìn ngang, chân trời ở HOR.
// uSun = (x, y) toạ độ ảnh tâm mặt trời + bán kính (px ảnh). Mặt trời đang lặn: chìm ~1/4 dưới chân trời, bị khúc xạ
// khí quyển ép dẹt ~12%. Trời: dải sáng sát chân trời (rực nhất phía mặt trời) + quầng tán xạ quanh mặt trời, lên cao
// tối dần thành tím thẫm. gWarm = phần ánh sáng mang màu hoàng hôn → main() pha tông tím sang tím hồng.
const float SUN_E = .6;                                               // "năng lượng" đĩa mặt trời → vệt nắng trên biển
const vec4 AUR = vec4(.25, .03, .14, .1);                              // 2 quầng hẹp quanh mặt trời: (độ sáng, góc rad)
float gWarm = 0.;
float FZ = 1.;                                                       // px màn hình / px ảnh (có tính zoom máy quay)
vec3 qDir(vec2 q){ return normalize(vec3((q.x - CXI) / FOC, (HOR - q.y) / FOC, 1.)); }
// trời (chưa tính đĩa + quầng hẹp). el: độ cao, da: lệch phương vị so với mặt trời, ga: góc tới mặt trời (rad); w: độ ấm
float skyB(float el, float da, float ga, out float w){
  float e = max(el, 0.), hz = exp(-da * da / .18);                   // dải chân trời rực nhất phía mặt trời (~±25°)
  float L = (.06 + .22 * hz) * exp(-e / .05) + (.03 + .08 * hz) * exp(-e / .18) + .05 * exp(-ga / .3) + .02 + .045 * exp(-e / .25);
  w = clamp(.7 * exp(-e / .06) * (.45 + .55 * hz) + .5 * exp(-ga / .12), 0., .75);
  return L * (el < 0. ? mix(.45, 1., exp(el / .02)) : 1.);           // mặt sóng soi xuống dưới chân trời: gặp sóng khác, tối hơn
}
// biển động lúc chiều: 12 sóng nước sâu (bước sóng, hướng ° so với hướng chạy thẳng vào bờ / máy quay, độ dốc A·k),
// ω = √(g·k). 4 con sóng lừng dài chạy gần thẳng vào bờ (đỉnh sóng song song chân trời, cuộn dần về phía vách) + sóng
// gió ngắn toả rộng. Dạng Gerstner (độ nhọn QC): nước dồn về đỉnh → đỉnh nhọn, bụng thoải; chỗ mặt nước bị dồn "gập"
// lại (Jacobian nhỏ) là chỗ sóng vỡ → bọt trắng.
const float GW = .33, QC = .85;                                      // g = 9.8 m/s² ÷ 30 m
const vec3 WV[12] = vec3[12](vec3(5.2, 0., .13), vec3(3.4, -24., .16), vec3(2.4, 13., .2), vec3(1.7, -38., .17),
  vec3(1.15, 33., .1), vec3(.78, -48., .09), vec3(.52, 48., .085), vec3(.35, -22., .085), vec3(.23, 62., .08),
  vec3(.15, -46., .075), vec3(.095, 16., .07), vec3(.06, -58., .065));
const int DRV = 2;                                                   // con sóng lừng "đánh nhịp" sóng đập vào đá (chu kỳ ~6,8 s)
// ---- hình học mặt biển: 4 sóng dài nhất (cao tới ~10 m) dựng thành mặt sóng thật → mặt biển dâng hạ, đỉnh sóng che
// khuất chân sóng phía sau, nước dâng ngập chân đá. Gerstner: điểm nước gốc w bị dồn ngang D(w) và nhô lên h(w); tại vị
// trí ngang x thì w ≈ x − D(x) → độ cao ≈ h(x) − ∇h·D (bậc 1). kp: phần sóng còn dựng hình (ở xa sóng ngắn chỉ còn tô bóng)
vec3 gBig(vec2 x, vec4 kp){                                          // → (độ cao, độ dồn ngang D)
  float h = 0.; vec2 g = vec2(0.), D = vec2(0.);
  for (int i = 0; i < 4; i++){
    vec3 P = WV[i];
    float k = 6.2832 / P.x, th = radians(P.y), A = kp[i] * P.z / k;
    vec2 dir = vec2(sin(th), -cos(th));
    float ph = k * dot(dir, x) - sqrt(GW * k) * uT + float(i) * 2.39, c = cos(ph);
    h += A * sin(ph); g += k * A * c * dir; D += QC * A * c * dir;
  }
  return vec3(h - dot(g, D), D);
}
// tia nhìn qua điểm ảnh q (lớp sau) chạm mặt sóng ở đâu: dò từ gần ra xa trong dải mặt sóng có thể chạm tới
// (Z0·(1 ± độ cao tối đa)), gặp chỗ tia chui xuống dưới mặt nước thì nội suy (+ chỉnh 1 lần). Sóng nào ngắn hơn ~5 bước dò
// thì thôi dựng hình (khỏi răng cưa); rất xa thì mặt biển coi như phẳng. → điểm chạm (ngang), G = (độ cao, D)
float gZ = 1e4;                                                      // khoảng cách tới điểm chạm (để so với đá)
vec2 seaHit(vec2 q, out vec3 G){
  float iz = (q.y - HOR) / FOC, Z0 = 1. / iz;
  vec2 dr = vec2((q.x - CXI) / FOC, 1.);
  G = vec3(0.);
  vec4 kp = 1. - smoothstep(vec4(WV[0].x, WV[1].x, WV[2].x, WV[3].x) * 5., vec4(WV[0].x, WV[1].x, WV[2].x, WV[3].x) * 9., vec4(Z0));
  float hm = dot(kp, vec4(WV[0].x * WV[0].z, WV[1].x * WV[1].z, WV[2].x * WV[2].z, WV[3].x * WV[3].z)) / 6.2832 + .015;
  if (hm < .02) return dr * Z0;
  float dz = Z0 * 2. * hm / 10., za = Z0 * (1. - hm), fa = 1. - za * iz - gBig(dr * za, kp).x;
  for (int i = 0; i < 10 + uZ; i++){
    float zb = za + dz;
    G = gBig(dr * zb, kp);
    float fb = 1. - zb * iz - G.x;
    if (fb < 0.) {
      float zm = za + dz * fa / (fa - fb);
      G = gBig(dr * zm, kp);
      float fm = 1. - zm * iz - G.x;
      return dr * (fm < 0. ? za + (zm - za) * fa / (fa - fm) : zm + (zb - zm) * fm / (fm - fb));
    }
    za = zb; fa = fb;
  }
  return dr * za;
}
float drvPh(vec2 w){                                                 // pha con sóng đó tại điểm w trên mặt biển
  float k = 6.2832 / WV[DRV].x, th = radians(WV[DRV].y);
  return k * dot(vec2(sin(th), -cos(th)), w) - sqrt(GW * k) * uT + float(DRV) * 2.39;
}
// số đỉnh sóng đã đi qua (tính từ toạ độ đỉnh sóng s = hướng sóng · w): phần nguyên = con sóng thứ mấy (chung cho mọi
// điểm nó đi qua), phần lẻ = đã bao lâu kể từ lúc đỉnh sóng tới đó (÷ chu kỳ)
float drvCyc(float s){
  float k = 6.2832 / WV[DRV].x;
  return (1.5708 - k * s + sqrt(GW * k) * uT - float(DRV) * 2.39) / 6.2832;
}
// sóng lừng tới theo từng đợt: con lớn con nhỏ xen kẽ, thỉnh thoảng một đợt sóng lớn liền nhau
float setS(float n){ return clamp(.5 + .3 * sin(n * 1.7 + 1.3) + .45 * (hash12(vec2(n, 7.7)) - .5), .15, 1.); }
// nước trắng quanh một vật cản: đỉnh sóng lừng tới chân đá → đập vào, nước trắng xoá dạt ra xung quanh (nhanh rồi chậm
// dần) rồi tan trong vài giây; con sau đập tiếp khi bọt con trước chưa tan hết → dạt dào không dứt.
// d: khoảng cách thật trên mặt biển tới chân đá (m); s: toạ độ đỉnh sóng của điểm chân đá gần nhất; Rm: tầm dạt xa nhất (m)
float washF(float d, float s, float Rm){
  float cyc = drvCyc(s), T = 6.2832 / sqrt(GW * 6.2832 / WV[DRV].x);
  float F = .5 * exp(-d / 6.);                                         // sát chân đá: lúc nào cũng sủi bọt
  for (int j = 0; j < 2 + uZ; j++){                                         // con vừa đập + con trước (bọt chưa tan)
    float n = floor(cyc) - float(j), tau = (fract(cyc) + float(j)) * T, S = setS(n);
    float R = Rm * (.4 + .6 * S) * (1. - exp(-tau / 1.6));             // mép nước trắng đang dạt ra
    F += .9 * (1. + S) * smoothstep(R + 5., R - 3., d) * exp(-tau / 4.) * (.4 + .6 * exp(-d / (.5 * Rm)));
    F += .7 * S * exp(-(d - R) * (d - R) / 16.) * exp(-tau / 2.5);     // mép sóng trào: cuộn trắng nhất
  }
  return F;
}
// vân bọt dạng lưới: nhiều tầng "gờ" (1 − |2n − 1|: sáng thành sợi dọc đường n = ½) → bọt kết thành mạng sợi trắng
// quanh những ô nước tối như bọt sóng thật. Lọc dị hướng theo vết 1 px (fp: ngang / dọc theo chiều sâu): chiều sâu bị
// phối cảnh ép rất mạnh → kéo giãn vân theo chiều sâu cho đủ ~3 px, chiều ngang giữ nguyên chi tiết → ở xa bọt thành
// những vệt ngang mảnh như ảnh chụp, không răng cưa. → (vân 0..1, trung bình .75; phần chi tiết còn thấy được)
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .103, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float gnoise(vec2 p){                                                // nhiễu gradient (không lộ lưới ô vuông như nhiễu giá trị)
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  float a = dot(hash22(i) * 2. - 1., f), b = dot(hash22(i + vec2(1., 0.)) * 2. - 1., f - vec2(1., 0.));
  float c = dot(hash22(i + vec2(0., 1.)) * 2. - 1., f - vec2(0., 1.)), d = dot(hash22(i + 1.) * 2. - 1., f - 1.);
  return .5 + .9 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec3 foamN(vec2 w, vec2 fr, vec2 fp){
  float f = 0., g = 0., a = .5, k = 0., at = 0.;
  mat2 R = mat2(1.);
  for (int i = 0; i < 5 + uZ; i++){
    vec2 sc = vec2(fr.x, min(fr.y, .35 / fp.y));                    // chu kỳ / đơn vị (chiều sâu bị giới hạn)
    float keep = 1. - smoothstep(.25, .5, sc.x * fp.x);
    if (keep <= 0.) break;                                          // các tầng mịn hơn nữa không thấy được → trung bình
    float n = gnoise(R * (w * sc) + vec2(3.7, 1.9) * float(i));
    f += a * mix(.75, max(1. - abs(2. * n - 1.), 0.), keep); g += a * mix(.5, n, keep); k += a * keep; at += a;
    a *= .5; fr *= 2.; R = R * mat2(.8, .6, -.6, .8);               // mỗi tầng xoay đi một góc
  }
  return vec3(f + .75 * (.97 - at), k, g + .5 * (.97 - at)) / .97;  // (vân lưới, phần chi tiết còn thấy, vân mảng)
}
// độ phủ c (0..1) → bọt tại chỗ (0..1): ngưỡng theo phân bố của vân → phủ ≈ c. Bọt mỏng: chỉ còn sợi lưới mảnh; bọt
// dày: mảng trắng to nhỏ không đều (vân mảng, trung bình .5 ± .11) loang ra, chừa vài vũng nước tối méo mó (không thành
// "sỏi" đều nhau). Chi tiết mất hết (ở xa) → tự chuyển thành độ phủ mịn ≈ c
float foamCov(vec3 fk, float c){
  float wd = 1. - fk.y;
  float lace = clamp((fk.x - mix(.93, .6, min(c, .7))) / (.06 + .34 * wd) + .5, 0., 1.);
  float blob = clamp((fk.z - mix(.78, .3, c)) / (.05 + .3 * wd) + .5, 0., 1.);
  return max(lace, blob);
}
// một "thuỳ" sáng của mặt trời / quầng phản chiếu qua mặt sóng nhám: mật độ Gauss trong không gian độ dốc
// (d: độ dốc còn thiếu; v: phương sai độ dốc sóng nhỏ hơn ô chấm; sa: độ rộng góc của nguồn sáng)
float lobe(vec2 d, vec2 v, float sa, float den){
  vec2 c = vec2(sa / den, .5 * sa), t = v + c * c;                    // lệch ngang của nguồn → cần mặt sóng nghiêng ngang rất nhiều
  return exp(-.5 * dot(d * d, 1. / t)) / (6.2832 * sqrt(t.x * t.y));
}
float seaL(vec2 qb, vec2 qf, vec3 M, out float wo){
  vec3 gh; vec2 x = seaHit(qb, gh);                                    // điểm tia nhìn chạm mặt sóng
  vec2 w = x - gh.yz;                                                 // điểm nước gốc → mọi con sóng tính tại đây
  gZ = x.y;
  vec2 qx = vec2(CXI + x.x * FOC / x.y, HOR + FOC / x.y);             // điểm đó trên ảnh (mặt phẳng) → tra bản đồ bờ
  vec3 V = normalize(vec3(-x.x, 1. - gh.x, -x.y));                    // từ mặt biển về máy quay
  // ~1,4 px màn hình phủ bao nhiêu mét biển (ngang / dọc theo hướng nhìn – dọc kéo dài rất nhanh khi ra xa): sóng còn
  // thấy được tới cỡ vài px (nét như ảnh vách đá), ngắn hơn nữa thì chỉ còn làm mặt nước "nhám" → vệt nắng loe ra (chống răng cưa)
  float cpx = uCell / FZ;                                             // 1 ô chấm = bao nhiêu px ảnh
  vec2 fp = vec2(x.y, x.y * x.y) / FOC * (1.4 / FZ);
  vec2 s = vec2(0.), v = vec2(.0025);
  vec3 jc = vec3(0.);                                                 // Σ Q·A·k·sin θ·(dir ⊗ dir) của các sóng thấy được
  float vj = 0.;                                                      // phương sai phần "gập" của các sóng quá nhỏ
  for (int i = 0; i < 12; i++){
    vec3 P = WV[i];
    float k = 6.2832 / P.x, th = radians(P.y);
    vec2 dir = vec2(sin(th), -cos(th));
    float ph = k * dot(dir, w) - sqrt(GW * k) * uT + float(i) * 2.39;
    float keep = 1. - smoothstep(.25, .5, length(dir * fp) / P.x);
    if (keep > 0.) {
      s += keep * (i < 5 ? 1. : 1. - uDv.x) * P.z * cos(ph) * dir;
      jc += keep * QC * P.z * sin(ph) * vec3(dir.x * dir.x, dir.x * dir.y, dir.y * dir.y);
    }
    v += (1. - keep * keep) * .5 * P.z * P.z * dir * dir;
    vj += (1. - keep * keep) * .5 * QC * QC * P.z * P.z;
  }
  if (uDv.x > 0.) {
    // zoom sát: 7 sóng ngắn ở trên hiện thành vài dải sọc đều (giả) → thay bằng phổ 20 sóng ngẫu nhiên (bước sóng
    // 23 m → 17 cm rải đều theo thang log, hướng tản ±70° quanh hướng gió, pha bất kỳ, tốc độ theo trọng lực), cùng
    // tổng độ dốc → mặt nước lăn tăn không theo khuôn nào như biển thật
    for (int i = 0; i < 20 + uZ; i++){                                     // (tham số tính sẵn ở JS: RW)
      vec4 A = uRW[i], B = uRW2[i];
      float keep = uDv.x * (1. - smoothstep(.25, .5, length(A.yz * fp) / B.z));
      if (keep <= 0.) continue;
      s += keep * A.w * cos(A.x * dot(A.yz, w) - B.x * uT + B.y) * A.yz;
      if (B.z < .06) v -= keep * keep * .5 * A.w * A.w * A.yz * A.yz;   // phần nhám nền đã hiện thành sóng
    }
    // gợn mao dẫn cỡ cm (gió mạnh) không bao giờ thấy được từng gợn, nhưng chiếm phần lớn độ dốc của mặt biển (Cox–Munk:
    // tổng phương sai độ dốc ~.05 lúc gió 10 m/s) → zoom sát vẫn còn nhám ~.008: nắng loé lấm tấm khắp mặt sóng
    v = max(v, vec2(.008 * uDv.x));
  }
  // mặt Gerstner: độ dốc thật = J⁻¹·(độ dốc gốc), J = I − Σ… ; det J nhỏ = nước dồn lại ở đỉnh → đỉnh nhọn, sắp vỡ
  float jxx = 1. - jc.x, jxy = -jc.y, jyy = 1. - jc.z, det = jxx * jyy - jxy * jxy;
  s = vec2(jyy * s.x - jxy * s.y, jxx * s.y - jxy * s.x) / max(det, .3);
  // mặt sóng quay về máy quay thì ít bị ép theo chiều sâu hơn mặt phẳng (mặt quay đi thì ngược lại) → vết 1 px trên
  // mặt nước theo chiều sâu nhỏ đi / to ra tương ứng (để vân bọt trên mặt sóng không bị kéo dọc thành vệt)
  vec2 fs = vec2(fp.x, fp.y / clamp(1. + dot(s, normalize(x)) * FOC / (qb.y - HOR), .25, 6.));
  vec2 rg = vec2(0.);
  if (uRipN > 0) { ripG(w, rg); s += rg * .6; }                      // gợn do chạm cũng làm méo vệt nắng
  vec3 n = normalize(vec3(-s.x, 1., -s.y)), R = reflect(-V, n);
  // mặt sóng soi trời chiều: mặt nghiêng về máy quay thấy trời cao (tối), mặt ngửa ra xa thấy dải rực sát chân trời
  // → sóng hiện lên sáng tối; mặt nhám nhỏ hơn ô chấm → nhìn thấy trời cao hơn một chút
  float rel = asin(clamp(R.y, -1., 1.)), rga = acos(clamp(dot(R, M), -1., 1.)), ws;
  float Ls = skyB(rel + .7 * sqrt(v.y), atan(R.x, R.z) - atan(M.x, M.z), rga, ws);
  // quầng quanh mặt trời soi xuống nước: tính theo đúng hướng phản chiếu, nhoè thêm theo độ nhám nhỏ hơn ô chấm
  // (mặt sóng nghiêng dọc làm tia phản chiếu lệch gấp đôi độ dốc); soi xuống dưới chân trời thì gặp sóng khác
  float s1 = sqrt(AUR.y * AUR.y + 2. * v.y), s2 = sqrt(AUR.w * AUR.w + 2. * v.y);
  float La = (AUR.x * AUR.y / s1 * exp(-rga / s1) + AUR.z * AUR.w / s2 * exp(-rga / s2)) * smoothstep(-.03, 0., rel);
  ws = (Ls * ws + La) / (Ls + La);
  Ls = fres(dot(n, V)) * (Ls + La);
  // vệt nắng: mặt sóng nào nghiêng đúng để phản chiếu đĩa mặt trời về máy quay thì loé sáng (Cox–Munk)
  vec3 Hv = M + V; float hl = length(Hv), hy = Hv.y / hl, den = M.y + V.y;
  vec2 d = -Hv.xz / Hv.y - s;
  float a = V.y / (1.414 * sqrt(v.y)), G = a < 1.6 ? 1. / (1. + (1. - 1.259 * a + .396 * a * a) / (3.535 * a + 2.181 * a * a)) : 1.;
  float glit = SUN_E * lobe(d, v, .5 * uSun.z / FOC, den);
  // ở xa sóng nhỏ hơn 1 px: vô số đốm loé nhập lại → cho chập chờn như quay thật (đốm dẹt ngang, ~1 ô chấm)
  vec2 gq = qb * vec2(.9, 1.8) / cpx;
  // (zoom sát: vẫn là vô số gợn cm nhỏ hơn ô chấm → đốm loé gắt hơn, nhảy nhanh hơn – mỗi đốm chỉ loé thoáng qua)
  float tsp = 1. + 3. * uDv.x;
  float tw = vnoise(gq + vec2(uT * 1.7, uT * .6) * tsp) * vnoise(gq * 1.7 - vec2(uT * 1.1 * tsp, 3.3));
  tw = mix(.2 + 3.2 * tw, .1 + 9. * tw * tw, uDv.x);
  glit *= mix(1., tw, max(clamp((v.y - .0025) / .014, 0., 1.), .8 * uDv.x));
  glit *= fres(dot(V, Hv) / hl) * G / (4. * max(V.y, .01) * hy * hy * hy * hy);
  float rl = .5 * smoothstep(.03, .6, -rg.y * 2.2) + .14 * smoothstep(.05, .5, length(rg) * 2.2);   // gợn chạm bắt sáng
  float L = Ls + glit + rl, wE = Ls * ws + glit + .7 * rl;
  // ---- bọt trắng. Khoảng cách thật trên mặt biển tới chân đá ngoài khơi (lớp sau) / chân vách (lớp trước), m
  vec2 qxf = qx + qf - qb;                                            // cùng điểm đó trên lớp trước (vách)
  float dR = texture(uM2, TUV(qx)).r * 60., dC = texture(uM2, TUV(qxf)).b * 60.;
  float sR = texture(uM3, TUV(qx)).r * 16. - 16.5, sC = texture(uM3, TUV(qxf)).b * 16. - 16.5;
  float pr = max(exp(-dR / 15.), exp(-dC / 22.));                    // gần đá: nước nông, sóng dựng đứng lên → vỡ nhiều
  // (1) đỉnh sóng vỡ ngoài khơi (chỗ mặt nước gập). Sóng nhỏ hơn ô chấm không vẽ ra được → tính xác suất mặt nước gập
  // theo phần sóng còn thấy ± phần nhỏ (ở xa: lấm tấm mịn, không nhấp nháy)
  float sj = sqrt(vj + .004), thc = .62 + .12 * pr;
  float cap = smoothstep(thc + 1.6 * sj, thc - 1.6 * sj, det);
  // (2) nước trắng quanh đá / chân vách: mỗi con sóng lừng đập vào → dạt ra rồi tan (washF)
  float F = max(washF(dR, sR, 24.), washF(dC, sC, 36.));
  // (3) sóng lừng vỡ: đỉnh sóng đổ trắng xuống mặt trước (phía máy quay), qua rồi để lại vệt bọt phía sau. Ngoài khơi
  // chỉ con lớn mới vỡ, từng đoạn dọc đỉnh sóng (~40 m); vào gần đá / vách thì nhiều đoạn vỡ hơn (vẫn loang lổ)
  float cyc = (1.5708 - drvPh(w)) / 6.2832, ul = fract(cyc), nc = floor(cyc), S = setS(nc);
  float thD = radians(WV[DRV].y), al = dot(vec2(cos(thD), sin(thD)), w);   // toạ độ dọc theo đỉnh sóng
  float sz = max(exp(-dR / 20.), exp(-dC / 28.));
  float seg = smoothstep(.5, .7, vnoise(vec2(al * .8, nc * 3.7)) + .7 * (S - .55) + .25 * sz);
  float brk = S * seg * max(smoothstep(30., 8., x.y), sz);
  F += brk * (.8 * smoothstep(.92, .985, ul) + .8 * smoothstep(0., .01, ul) * exp(-ul * 5.));
  float c = max(.85 * cap, clamp(F, 0., 1.));                         // độ phủ bọt
  if (c > .02) {
    c = clamp(c * (.3 + .8 * vnoise(w * vec2(3., 4.5) + vec2(1.3, -uT * .02)) + .6 * vnoise(w * vec2(1.1, 1.6) - 4.7)), 0., 1.);   // chỗ dày chỗ thưa (~10–30 m)
    vec2 wf = w + .25 * (vec2(vnoise(w * vec2(2.2, 3.) + 3.1), vnoise(w * vec2(2.2, 3.) + 8.7)) - .5);   // uốn vân → loang xoáy
    vec3 fk = foamN(wf + vec2(0., -uT * .015), vec2(14., 19.), fs);
    float fo = smoothstep(0., .6, foamCov(fk, c));
    float da = atan(w.x, w.y) - atan(M.x, M.z);                       // bọt trắng đục, ngược nắng thì sáng rực;
    float fL = (.58 + .42 * exp(-da * da / .06)) * (.68 + .9 * (fk.x - .75) + .35 * c);
    // bọt là lớp xốp tán xạ: mặt sóng ngửa về phía mặt trời (sườn sau, đỉnh sóng) được nắng chiều rọi sáng, sườn quay
    // về máy quay khuất nắng chỉ còn ánh trời → nước trắng vẫn thấy rõ hình con sóng
    fL *= mix(.5, 1.2, clamp(.55 + 2.2 * dot(n, M), 0., 1.));    // dày sáng, mỏng tối
    L = mix(L, fL, fo); wE = mix(wE, .5 * fL, fo);
  }
  wo = wE / max(L, 1e-4);
  return L;
}
// bụi nước khi sóng lừng đập vào đá: tấm nước bắn tung lên (phun nối nhau ~0,3 s), từng giọt bay theo đường đạn
// (trọng lực kéo xuống, gió đẩy sang phải), rồi còn lại màn sương lơ lửng trôi theo gió, loang ra và tan.
// d: toạ độ quanh chỗ đập (đơn vị = độ cao tối đa, lên trên là dương); a: tuổi ÷ thời gian bay lên tới đỉnh.
// Ở tuổi τ, giọt phóng với vận tốc v nằm ở v·τ − (0, τ²) (+ gió) → đổi ngược ra v của giọt đang ở d. Mật độ = hình quạt
// vận tốc phóng ÷ τ² (tấm nước loãng dần khi toả ra); vân lấm tấm lấy theo v nên mỗi chùm giọt bay đúng quỹ đạo của nó
float sprayD(vec2 d, float a, float sd){
  if (a <= 0. || a > 3.6) return 0.;
  float D = 0.;
  for (int j = 0; j < 4 + uZ; j++){
    float fj = float(j), tau = a - .09 * fj;
    if (tau <= .02) continue;
    vec2 v = vec2(d.x - .22 * tau * tau, d.y + tau * tau) / tau;
    if (v.y < .15) continue;
    // quạt phun rộng: giọt bắn toả ra nhiều hướng → ngọn bụi nước loe rộng ở trên (không nhọn như ngọn lửa); mỗi hướng
    // bắn xa gần khác nhau → mép trên tua tủa; tia nước đậm nhạt theo hướng bắn
    float ang = (v.x - .06) / (.18 + .42 * v.y), spd = length(v * vec2(.75, 1.)) / (2. - .3 * fj);
    float g = smoothstep(.15, .45, v.y) * exp(-1.4 * ang * ang);
    if (g < .01 || spd > 1.11) continue;                             // ngoài quạt phun: khỏi tính vân
    float reach = .74 + .2 * vnoise(vec2(ang * 1.6 + sd * 5.1, fj * .7 + sd)) + .14 * vnoise(vec2(ang * 6. + sd * 2.3, fj * 1.3));
    float jet = .45 + .55 * smoothstep(.3, .7, vnoise(vec2(ang * 4.5 + sd * 4.7, fj * 2.1 + sd)));
    float fan = g * smoothstep(reach + .03, reach - .2, spd) * jet;
    if (fan < .01) continue;
    float cl = gnoise(v * vec2(7., 6.) + vec2(sd * 7.3, fj * 4.1)) * gnoise(v * vec2(15., 12.) + vec2(fj * 2.7, sd * 3.9));
    D += fan * (.12 + 3.2 * smoothstep(.12, .45, cl)) / (tau * tau + .06);   // vón thành từng chùm nước trắng
  }
  // sương bụi lơ lửng sau khi tấm nước rơi xuống, gió đẩy trôi sang phải
  vec2 mc = vec2(.15 * a + .05 * a * a, .45 + .1 * a), e = (d - mc) / (vec2(.6, .4) * (.7 + .35 * a));
  float ee = dot(e, e);
  if (ee < 6. && a > .4) D += .3 * exp(-ee) * smoothstep(.4, 1.2, a) * exp(-.5 * a) * (.3 + vnoise(d * vec2(4., 5.) - vec2(uT * .5, 0.)));
  return D * smoothstep(-.06, .04, d.y);
}
// chỗ sóng đập: (x, y) toạ độ ảnh, độ cao bụi nước tối đa (px ảnh), hạt giống. [0, 2): 2 tảng đá ngoài khơi – sóng đập
// mặt bên kia, bụi nước vọt lên sau tảng đá (đá che phần dưới); [2, 4): cụm đá xa bên phải – màn bụi nước phủ lên
// chân đá; [4, 7): chân vách (lớp trước, vọt lên dọc mép vách)
const vec4 SPRAY[7] = vec4[7](vec4(311., 578., 110., 1.), vec4(109., 688., 130., 2.), vec4(1150., 500., 120., 3.),
  vec4(1265., 535., 150., 4.), vec4(515., 708., 190., 5.), vec4(628., 652., 210., 6.), vec4(735., 590., 130., 7.));
const int SP_FRONT = 2, SP_CLIFF = 4;
vec2 sprayAll(vec2 qb, vec2 qf){                                       // → (sau đá, trước cụm đá xa)
  vec2 D = vec2(0.);
  for (int i = 0; i < 7 + uZ; i++){
    vec4 E = SPRAY[i];
    vec2 d = ((i < SP_CLIFF ? qb : qf) - E.xy) / E.z;
    if (d.x < -2.6 || d.x > 4. || d.y < -2.8 || d.y > .15) continue;
    vec2 w = seaW(E.xy);
    float cyc = (1.5708 - drvPh(w)) / 6.2832, n = floor(cyc), S = setS(n);
    float hi = S * (.6 + .4 * hash12(vec2(n, E.w)));                   // con sóng đủ lớn mới tung bụi
    if (hi < .2) continue;
    float h = .5 + .75 * S * S;                                         // sóng càng lớn bụi càng cao (con lớn: gấp ~2,5)
    float tp = sqrt(2. * E.z * h * w.y * 30. / FOC / 9.8);              // thời gian bay lên tới đỉnh (s)
    float a = fract(cyc) * 6.2832 / sqrt(GW * 6.2832 / WV[DRV].x) / tp;
    if (a > 3.6) continue;
    // khung bao đám bụi nước ở tuổi a (giọt bay + màn sương trôi theo gió): ngoài khung thì khỏi tính
    vec2 dn = vec2(d.x, -d.y) / h;
    float ex = min(a, 1.3), mx = a > .4 ? .84 + .42 * a : 0., mcx = .15 * a + .05 * a * a;
    if (dn.y < -.08 || dn.y > max(min(2.3 * a, 1.3), a > .4 ? 1.01 + .38 * a : 0.) + .1 ||
        dn.x < min(-1.7 * ex, mcx - mx) - .15 || dn.x > max(1.7 * ex + .25 * a * a, mcx + mx) + .15) continue;
    float sd = sprayD(dn, a, E.w + n * 1.7) * smoothstep(.2, .45, hi);
    if (i >= SP_FRONT && i < SP_CLIFF) D.y += sd; else D.x += sd;
  }
  return D;
}
// vài dải mây tầng mỏng ở độ cao ~2 km (66 đơn vị), chỉ nằm thấp trên chân trời (~1–7°): lấy mẫu trên mặt phẳng mây
// → phối cảnh tự ép mây thành những vệt ngang dẹt dần về chân trời như ảnh thật; trời cao để trống cho chữ dễ đọc.
// Chi tiết nhỏ hơn ~2 px màn hình thay bằng giá trị trung bình (không răng cưa, không nhấp nháy). Trả về độ dày quang học.
float cloudTau(vec3 D){
  float band = smoothstep(.012, .035, D.y) * smoothstep(.13, .07, D.y);
  if (band <= 0.) return 0.;
  float y = D.y, px = 66. / (FOC * FZ * y * y);                  // 1 px màn hình ≈ bao nhiêu đơn vị (theo chiều sâu)
  vec2 p = D.xz * (66. / y) * vec2(.0045, .018) + vec2(uT * .002 + 3.7, 1.3);   // kéo dài theo hướng gió (ngang), trôi chậm
  float f = 0., a = .5, sc = .018, k0 = 0.;
  for (int i = 0; i < 7 + uZ; i++){
    float keep = 1. - smoothstep(.2, .45, sc * px);
    if (i == 0) k0 = keep;
    f += a * mix(.5, vnoise(p), keep);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(.31 * f, 0.); a *= .58; sc *= 2.;
  }
  return 3. * mix(.04, smoothstep(.6, .7, f), k0) * band;
}
float skyL(vec2 qb, vec3 M, out float wo){
  vec3 D = qDir(qb);
  float ga = acos(clamp(dot(D, M), -1., 1.)), da = atan(D.x, D.z) - atan(M.x, M.z), w;
  float La = AUR.x * exp(-ga / AUR.y) + AUR.z * exp(-ga / AUR.w);   // quầng sáng quanh mặt trời (tán xạ về phía trước)
  float L = skyB(asin(D.y), da, ga, w) + La, wE = (L - La) * w + La;
  // đĩa mặt trời: dẹt theo chiều đứng (khúc xạ), phần dưới chân trời bị biển che (chỉ vẽ trời khi qb.y < HOR)
  vec2 mu = (qb - uSun.xy) / (uSun.z * vec2(1., .88));
  float e = 1.2 / (FZ * uSun.z), r = length(mu), disc = 1. - smoothstep(1. - e, 1. + e, r);
  L = mix(L, 2.4 * (.8 + .2 * sqrt(max(1. - r * r, 0.))), disc); wE = mix(wE, L, disc);
  // mây: che bớt trời + mặt trời phía sau; được nắng thấp chiếu từ dưới lên. Gần mặt trời: tán xạ về phía trước rất
  // mạnh → mép mây mỏng sáng rực (viền bạc), lõi mây dày tối thành bóng; xa mặt trời: mặt dưới mây ửng hồng nhẹ
  float tau = cloudTau(D);
  if (tau > .001) {
    float T = exp(-tau), ph = .25 + 1.4 * exp(-ga / .12) + 3. * exp(-ga / .035);
    float Lc = .45 * ph * tau * T + .12 * (.5 + .5 * exp(-da * da / .18)) * (1. - T);
    L = L * T + Lc; wE = wE * T + Lc;
  }
  wo = wE / L;
  return L;
}
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// tóc bay: vài sợi mảnh mọc từ đỉnh → gáy, gió từ biển thổi ra sau (sang phải) như vạt áo; sợi tóc bắt nắng chiều.
// Mỗi sợi: đường cong Bézier bậc 2 (vươn ra khỏi tóc rồi xuôi theo gió) + sóng phất phơ chạy dọc sợi, mạnh dần về ngọn
float hairL(vec2 q){
  vec2 h = q - vec2(921., 301.);                                     // tâm đầu (px ảnh)
  if (h.x < -13. || h.x > 33. || h.y < -25. || h.y > 6.) return 0.;
  float L = 0., aa = .9 / FZ;
  for (int i = 0; i < 4 + uZ; i++){
    float fi = float(i), r1 = hash12(vec2(fi, 7.3)), r2 = hash12(vec2(fi, 1.9));
    float an = radians(-72. + fi * 19. + 6. * r1);                    // gốc: đỉnh sau → gáy
    vec2 nr = vec2(cos(an), sin(an)), r0 = 9.8 * nr;
    float len = 8. + 6. * r2;
    vec2 wd = normalize(vec2(1., -.1 + .12 * (r1 - .5))), pr = vec2(-wd.y, wd.x);
    vec2 c = r0 + nr * len * .25, e = r0 + wd * len;
    float ph = fi * 1.7 + 6.2832 * r1, amp = (.75 + .25 * sin(uT * 1.6 + fi)) * (1.1 + .9 * r2);
    vec2 pa = r0;
    for (int j = 1; j <= 6 + uZ; j++){
      float t = float(j) / 6.;
      vec2 pb = mix(mix(r0, c, t), mix(c, e, t), t) + pr * amp * t * t * sin(7.5 * t - uT * (10. + 3. * r2) + ph);
      float th = mix(.32, .12, t);
      L = max(L, (1. - .5 * t) * (1. - smoothstep(th, th + aa, sdSeg(h, pa, pb))));
      pa = pb;
    }
  }
  return L;
}
// ---- cá ngừ (cảnh lặn). Dáng nhìn ngang, đầu về +x, lưng về +y, đơn vị = chiều dài thân: thân thoi (dày nhất ~1/3
// từ mõm, cao = 1/4 dài), cuống đuôi mảnh, đuôi lưỡi liềm, vây lưng 2 + vây hậu môn hình lưỡi hái, vây lưng 1 thấp.
// → (khoảng cách tới mép thân, tới mép vây); tb: pha quẫy đuôi
float fishH(float x){ x = clamp(x, 0., 1.); return .022 * x + .118 * pow(max(sin(3.1416 * pow(x, .62)), 0.), 1.25); }
float sdTap(vec2 p, vec2 a, vec2 b, float ra, float rb){             // đoạn thẳng thon dần (vây)
  vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
  return length(pa - ba * h) - mix(ra, rb, h);
}
vec2 fishSD(vec2 l, float tb){
  float x = .5 - l.x, h = fishH(x), hp = (fishH(x + .01) - fishH(x - .01)) * 50.;
  float db = x < 0. ? length(l - vec2(.5, 0.)) : x > 1. ? length(vec2(x - 1., max(abs(l.y) - .022, 0.)))
                    : (abs(l.y) - h) / sqrt(1. + hp * hp);
  float sw = .03 * sin(tb);
  float df = min(sdTap(l, vec2(-.48, 0.), vec2(-.64 + sw, .17), .026, .004), sdTap(l, vec2(-.48, 0.), vec2(-.64 - sw, -.17), .026, .004));
  df = min(df, sdTap(l, vec2(-.06, .09), vec2(-.18, .2), .03, .003));        // vây lưng 2
  df = min(df, sdTap(l, vec2(-.05, -.085), vec2(-.16, -.185), .028, .003));  // vây hậu môn
  df = min(df, sdTap(l, vec2(.14, .11), vec2(.05, .16), .024, .003));         // vây lưng 1
  return vec2(db, df);
}
// bụi nước lúc cá phá mặt nước phóng lên / lao xuống (cùng kiểu bụi nước sóng đập, nhỏ hơn) + giọt nước văng khỏi
// thân cá: mỗi giọt rời thân (phía đuôi) lúc t0 với vận tốc của cá ± chút, rồi bay theo đường đạn, rơi lại xuống nước.
// Ngược nắng nên mỗi giọt loé sáng thành 1 đốm
float fishSpray(vec2 qb){
  float D = 0.;
  for (int i = 0; i < 2 + uZ; i++){
    vec4 S = uSpl[i];
    if (S.z <= 0. || S.w <= 0. || S.w > 3.6) continue;
    vec2 d = (qb - S.xy) / S.z;
    if (d.x < -2.8 || d.x > 3.4 || d.y < -2.8 || d.y > .3) continue;
    D += sprayD(vec2(d.x, -d.y), S.w, 11.3 + 4.1 * float(i));
  }
  float te = uDrp.z;
  if (te > 0. && te < 2.6 && qb.x > uDrb.x && qb.x < uDrb.z && qb.y > uDrb.y && qb.y < uDrb.w) {
    float ex = FOC / uDrp.w;                                           // px ảnh / đơn vị ở chỗ cá
    for (int i = 0; i < 22 + uZ; i++){
      float fi = float(i), r1 = hash12(vec2(fi, 3.1)), r2 = hash12(vec2(fi, 7.7)), r3 = hash12(vec2(fi, 1.3));
      float t0 = .5 * r1 * r1, a = te - t0;
      if (a <= 0. || a > 1.6) continue;
      vec2 V0 = uDrv - vec2(0., .327 * t0);
      vec2 P = uDrp.xy + uDrv * t0 - vec2(0., .1635 * t0 * t0) - normalize(V0) * (.15 + .3 * r2) * .0533;
      P += (V0 * (.45 + .35 * r3) + (vec2(r2, r3) - .5) * vec2(.05, .07)) * a - vec2(0., .1635 * a * a);   // giọt nhỏ bị gió cản → tụt lại sau đuôi
      if (P.y < uDrp.y - .03) continue;
      float rr = (.9 + 1.3 * r3) / FZ;
      D += 1.4 * smoothstep(rr * 1.4, rr * .4, length(qb - vec2(CXI + P.x * ex, HOR + (1. - P.y) * ex)));
    }
  }
  return D;
}
vec3 hero(vec2 p){
  vec2 q0 = (p - uFit.yz) / uFit.x;
  q0 = uZoomH.yz + q0 / uZoomH.x;                                     // máy quay zoom: (độ zoom, độ lệch)
  FZ = uFit.x * uZoomH.x;
  // lớp sau (trời, biển, đá ngoài khơi) xa → lệch ít theo parallax, mặt trời ở vô cực đi cùng chân trời;
  // lớp trước (vách + người) gần → lệch nhiều, người là tâm xoay nên đứng yên
  vec2 qb = q0 - (PD - max(q0.y - HOR, 0.) / (FOC * 26.)) * KP * uCam;
  float df = (max(q0.y, 536.) - HOR) / FOC * (.4 + .6 * smoothstep(450., 800., q0.x));
  vec2 qf = q0 - (PD - df) * KP * uCam;
  vec3 M = qDir(uSun.xy);
  float coat = texture(uM2, TUV(qf)).g, bL = 0., bE = 0.;
  if (texture(uM1, TUV(qf)).r < .999 || coat > .003) {                // lớp sau bị vách / người che kín thì khỏi tính
    // ---- lớp sau: trời chiều có mặt trời lặn + biển động (bọt dạt quanh đá / chân vách)
    float bw;
    bL = qb.y > HOR ? seaL(qb, qf, M, bw) : skyL(qb, M, bw); bE = bL * bw;
    // bụi nước sóng đập: trắng đục, nắng chiều xuyên qua từ phía sau nên càng gần hướng mặt trời càng sáng rực
    // (cảnh lặn: bụi nước chân vách / đá ở ngay trước ống kính – zoom 10–20 lần thành mây trắng nhoè che mất con cá →
    // máy quay "bấm" vào quãng giữa 2 đợt sóng đập)
    vec2 sd = uDv.x < 1. ? sprayAll(qb, qf) * (1. - uDv.x) : vec2(0.);
    float sl = .66 + .5 * exp(-acos(clamp(dot(qDir(qb), M), -1., 1.)) / .45);
    if (sd.x > .001) { float sa = smoothstep(.04, .85, 1. - exp(-1.2 * sd.x)); bL = mix(bL, sl, sa); bE = mix(bE, .6 * sl, sa); }
    // đá ngoài khơi + cụm đá xa bên phải: lấy từ ảnh gốc (che phần dưới bụi nước phía sau). Sóng dâng cao hơn chân đá
    // (tia nhìn chạm mặt nước trước khi tới đá) → nước trắng ngập lên che chân đá, rút xuống thì đá lộ ra lại
    vec4 mb = texture(uM1, TUV(qb));
    float ra = clamp(1. - mb.g - mb.b, 0., 1.);
    if (ra > .001) {
      float Zr = FOC / max(qb.y + texture(uM3, TUV(qb)).g * 128. - HOR, .4);
      ra *= smoothstep(-.015, .015, gZ / Zr - 1.);
      float rL = lum(texture(uFg, TUV(qb)).rgb); bL = mix(bL, rL, ra); bE = mix(bE, .25 * rL, ra);
    }
    if (sd.y > .001) { float sa = smoothstep(.04, .85, 1. - exp(-1.2 * sd.y)); bL = mix(bL, sl, sa); bE = mix(bE, .6 * sl, sa); }
    // ---- cá ngừ nhảy (cảnh lặn): thân tối ngược nắng (bụng bạc nhỉnh hơn lưng), vây mỏng ửng sáng, mép quay về phía
    // mặt trời loé một đường viền nắng; phần thân còn dưới mặt nước bị nước che (tia nhìn chạm mặt sóng trước khi tới cá)
    if (uFish.z > 0.) {
      vec2 dq = qb - uFish.xy;
      if (dot(dq, dq) < .5 * uFish.z * uFish.z) {
        vec2 dd = vec2(cos(uFish.w), sin(uFish.w)), nn = vec2(-dd.y, dd.x);
        vec2 l = vec2(dot(dq, dd), dot(dq, nn)) / uFish.z;
        vec2 f = fishSD(l, uFish2.y);
        float aa = .7 / (FZ * uFish.z);
        float mb = 1. - smoothstep(-aa, aa, f.x), mf = (1. - smoothstep(-aa, aa, f.y)) * (1. - mb);
        float m = (mb + mf) * smoothstep(-.003, .003, gZ / uFish2.x - 1.) * uFish2.w;
        if (m > .001) {
          const float e = .012;
          vec2 gn = normalize(vec2(fishSD(l + vec2(e, 0.), uFish2.y).x - f.x, fishSD(l + vec2(0., e), uFish2.y).x - f.x) + 1e-5);
          vec2 su = normalize(uSun.xy - uFish.xy);
          float rim = clamp(dot(gn, vec2(dot(su, dd), dot(su, nn))) * 1.3 + .1, 0., 1.) * exp(min(f.x, 0.) / .022);
          float Lb = .045 + .035 * smoothstep(.04, -.08, l.y) + 1.15 * rim;
          float Lc = mix(.2, Lb, mb / max(mb + mf, 1e-4));
          bL = mix(bL, Lc, m); bE = mix(bE, .85 * Lc, m);
        }
      }
    }
    float fs = uDrp.w > 0. ? fishSpray(qb) : 0.;
    if (fs > .001) { float sa = smoothstep(.04, .85, 1. - exp(-1.2 * fs)); bL = mix(bL, sl, sa); bE = mix(bE, .6 * sl, sa); }
  }
  // ---- lớp trước: vách + người
  if (coat > .003) {                                    // vạt áo bay phần phật theo gió
    float ph = uT * 7.2 - qf.x * .15;
    qf -= coat * vec2(1.3 * sin(ph + 1.4), 2.6 * sin(ph) + .9 * sin(uT * 12.7 - qf.x * .33));
  }
  float a = texture(uM1, TUV(qf)).r, fL = lum(texture(uFg, TUV(qf)).rgb);
  float L = mix(bL, fL, a), wE = mix(bE, .25 * fL, a);               // vách + người ngược sáng: chủ yếu ánh trời (ít ấm)
  // viền ngược sáng: mặt trời ở vô cực → trên ảnh, hướng sáng tại mỗi điểm = hướng từ điểm đó tới mặt trời. Mép vách /
  // người quay về phía đó sáng lên một đường mảnh (nắng chiều xuyên qua mép), tách bóng người khỏi nền trời
  const vec2 E = vec2(2.2, 0.);
  vec2 gA = vec2(texture(uM1, TUV(qf + E)).r - texture(uM1, TUV(qf - E)).r,
                 texture(uM1, TUV(qf + E.yx)).r - texture(uM1, TUV(qf - E.yx)).r);
  float rim = a * .7 * clamp(dot(-gA, normalize(uSun.xy - qf)) * 1.4, 0., 1.);
  L += rim; wE += rim;
  float hr = .88 * hairL(qf) * (1. - .7 * a);                        // trên nền tóc tối thì chìm, bay ra nền trời mới bắt nắng
  if (hr > L) { L = hr; wE = hr; }
  gWarm = clamp(wE / max(L, 1e-4), 0., 1.);
  vec2 sp = p / uRes;
  L *= mix(1. - .2 * uDv.y, 1., smoothstep(0., .45, sp.x));   // tối nhẹ bên trái cho chữ dễ đọc (lặn: tắt dần)
  L *= 1. - .3 * smoothstep(.55, 1.25, length((sp - .5) * vec2(1.25, 1.)));
  return vec3(pow(L, .62) * 1.08);                      // đơn sắc, nâng vùng tối → vách + người lên tím rõ
}

