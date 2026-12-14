/* ============================ INTRO ============================ */
const float IOR = 1.333;
float fres(float c){ return .02 + .98 * pow(1. - clamp(c, 0., 1.), 5.); }
// Môi trường studio tối: vòm đèn trần (cao > 40°), 2 dải đèn hai bên (ngoài khung hình) và 1 đèn nhỏ rất sáng
// phía trước-trái (điểm long lanh). Mặt nước phẳng trong khung chỉ soi được tới ~34° và ±36° nên KHÔNG thấy
// đèn nào → nước phẳng đen tuyệt đối; chỉ chỗ có gợn (mặt nghiêng) mới bắt sáng.
float envI(vec3 d){
  float el = asin(clamp(d.y, -1., 1.)), az = abs(atan(d.x, d.z));
  float b = .012 * max(d.y, 0.);
  b += 4.2 * (1. + .8 * smoothstep(2.2, .6, az)) * smoothstep(.72, .88, el);           // vòm đèn trần (sau sáng hơn)
  b += 12. * smoothstep(.28, .14, abs(az - 1.17)) * smoothstep(-.1, .08, el) * smoothstep(.85, .6, el); // 2 dải đèn bên
  b += 30. * smoothstep(.9915, .9965, dot(d, normalize(vec3(-.5, .55, -.67))));        // đèn nhỏ phía trước-trái
  return b;
}
// Vòm đèn như mặt nước thấy: hộp đèn lớn có tâm sáng, mép tối dần → mỗi sườn gợn sáng nhất ở chỗ dốc nhất rồi mờ dần
// ra hai mép (đổ bóng tròn như sườn sóng thật) thay vì một dải sáng đều như nét vẽ
// + 1 đèn nhỏ rất chói trong vòm (sau-trái, cao ~52°): mỗi gợn có vài đốm loé trắng li ti ở đúng chỗ sườn nghiêng
// vừa khớp, chập chờn khi đỉnh sóng trôi qua – như ảnh chụp nước thật
float domeW(vec3 d){
  float el = asin(clamp(d.y, -1., 1.)), az = abs(atan(d.x, d.z));
  float c = dot(d, vec3(-.1355, .7907, .5973));                       // hướng đèn nhỏ (az −13°, el 52,3°)
  return 4.2 * (1. + .8 * smoothstep(2.2, .6, az)) * smoothstep(.72, .88, el) * (mix(.2, 2.2, smoothstep(.75, 1.35, el)) - 1.)
       + 70. * exp((c - 1.) / .0037);                                // ~3,5° quanh tâm đèn, rất chói (nhoè thành đốm tròn)
}
// Giọt nước = "nón tròn" (round cone): cầu r1 ở đáy, cầu r2 ở đỉnh cách h, nối tiếp tuyến. Lúc đầu r2 = r1, h = 0
// (cầu tròn); rơi càng nhanh đỉnh càng thon và dài ra (đáy nặng, tròn) → như bị trọng lực kéo xuống.
float sdDrop(vec3 p){
  p -= uDrop.xyz;
  float r1 = uDrop.w, r2 = uDef.x, h = max(uDef.y, 1e-4);
  float b = (r1 - r2) / h, a = sqrt(max(1. - b * b, 0.));
  vec2 q = vec2(length(p.xz), p.y);
  float k = dot(q, vec2(-b, a));
  if (k < 0.) return length(q) - r1;
  if (k > a * h) return length(q - vec2(0., h)) - r2;
  return dot(q, vec2(a, b)) - r1;
}
float marchDrop(vec3 ro, vec3 rd){
  if (uDef.z <= 0.) return -1.;
  vec3 oc = ro - uDrop.xyz - vec3(0., .5 * uDef.y, 0.);
  float R = uDrop.w + .5 * uDef.y + .02, b = dot(oc, rd), h = b * b - dot(oc, oc) + R * R;
  if (h < 0.) return -1.;
  h = sqrt(h);
  float t = max(-b - h, 0.), t1 = -b + h;
  if (t1 < 0.) return -1.;
  for (int i = 0; i < 40 + uZ; i++){
    float d = sdDrop(ro + rd * t);
    if (d < .0008) return t;
    t += d;
    if (t > t1) break;
  }
  return -1.;
}
vec3 nDrop(vec3 p){
  const vec2 e = vec2(.0015, -.0015);
  return normalize(e.xyy * sdDrop(p + e.xyy) + e.yyx * sdDrop(p + e.yyx) + e.yxy * sdDrop(p + e.yxy) + e.xxx * sdDrop(p + e.xxx));
}
// nước trong suốt: phản chiếu (Fresnel) + khúc xạ xuyên qua khối nước (N: pháp tuyến lúc vào, N2: lúc ra)
float shadeGlass(vec3 rd, vec3 N, vec3 T1, vec3 N2){
  float F = fres(dot(N, -rd));
  float col = F * envI(reflect(rd, N));
  vec3 T2 = refract(T1, -N2, IOR);
  if (dot(T2, T2) < .5) T2 = reflect(T1, -N2);
  float tr = T2.y > 0. ? envI(T2) : .04 * envI(reflect(T2, vec3(0., 1., 0.)));
  return col + (1. - F) * .93 * tr;
}
float shadeBody(vec3 P, vec3 N, vec3 rd, vec3 cen){     // khối gần tròn (cột nước): điểm ra ước theo hình cầu
  vec3 T1 = refract(rd, N, 1. / IOR);
  vec3 P2 = P + T1 * max(2. * dot(cen - P, T1), 0.);
  return shadeGlass(rd, N, T1, normalize(P2 - cen));
}
float shadeDrop(vec3 P, vec3 N, vec3 rd){               // giọt nước: dò điểm ra thật bên trong khối
  vec3 T1 = refract(rd, N, 1. / IOR);
  float t = .004;
  for (int i = 0; i < 24 + uZ; i++){ float d = -sdDrop(P + T1 * t); if (d < .0008) break; t += max(d, .001); }
  return shadeGlass(rd, N, T1, nDrop(P + T1 * t));
}
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float sdJet(vec3 p){                                    // cột nước bật lên + giọt nhỏ tách ra
  float d = 1e3;
  if (uJet.x > .01) {
    float hj = uJet.x, y = clamp(p.y, 0., hj);
    float r = mix(uJet.y, uJet.y * .6, y / hj) + .1 * exp(-max(p.y, 0.) * 9.);
    d = length(vec2(length(p.xz), p.y - y)) - r;
    if (uJet.z < 0.) d = smin(d, length(p - vec3(0., hj, 0.)) - uJet.w, .06);
  }
  if (uJet.z >= 0.) d = min(d, length(p - vec3(0., uJet.z, 0.)) - uJet.w);
  return d;
}
float marchJet(vec3 ro, vec3 rd){
  if (uJet.x <= .01 && uJet.z < 0.) return -1.;
  float a = dot(rd.xz, rd.xz), b = dot(ro.xz, rd.xz), c = dot(ro.xz, ro.xz) - .3;
  float h = b * b - a * c;
  if (h < 0. || a < 1e-6) return -1.;
  h = sqrt(h);
  float t = max((-b - h) / a, 0.), t1 = (-b + h) / a;
  if (t1 < 0.) return -1.;
  for (int i = 0; i < 44 + uZ; i++){
    vec3 p = ro + rd * t;
    float d = sdJet(p);
    if (d < .0015) return p.y > -.005 ? t : -1.;
    t += max(d * .85, .0015);
    if (t > t1) break;
  }
  return -1.;
}
vec3 nJet(vec3 p){
  const vec2 e = vec2(.0025, -.0025);
  return normalize(e.xyy * sdJet(p + e.xyy) + e.yyx * sdJet(p + e.yyx) + e.yxy * sdJet(p + e.yxy) + e.xxx * sdJet(p + e.xxx));
}
// một chuỗi gợn sóng tròn; sg = độ nhoè (ngoài vùng lấy nét)
void packet(vec2 q, float a, float A, float c, float k0, float w0, float w1, float sg, inout vec2 g){
  if (a <= 0. || A <= 0.) return;
  float r = length(q) + 1e-4, x = r - c * a;
  float w = sqrt((w0 + w1 * a) * (w0 + w1 * a) + sg * sg);
  if (abs(x) > 3. * w) return;
  float k = k0 / (1. + .12 * a);
  float e = A * exp(-x * x / (w * w)) * exp(-.5 * k * k * sg * sg) / sqrt(1. + r / .5);
  float ph = k * (x + .3 * c * a);   // sóng mao dẫn: đỉnh sóng chạy chậm hơn cả chùm (~0,7 lần) → đỉnh mới nhô lên ở mép
                                     // ngoài rồi trôi lùi qua chùm sóng như nước thật, không phải vòng tròn phóng to đều
  g += e * (-2. * x / (w * w) * cos(ph) - k * sin(ph)) * q / r;
}
vec2 surfG(vec2 q, float sg){
  vec2 g = vec2(0.);
  packet(q, uAge.x, uAmp.x, 2.1, 11.5, .18, .3, sg, g);
  packet(q, uAge.x - .08, uAmp.y, 1.2, 21., .1, .2, sg, g);
  packet(q, uAge.y, uAmp.z, 1.5, 17., .08, .22, sg, g);
  packet(q, uAge.x - .3, uAge.z, .75, 8., .3, .3, sg, g);   // sóng dài, lan chậm phía sau → mặt hồ còn dao động lâu
  float r = length(q) + 1e-4;
  if (uCrat.x > 0.) {                                   // hố lõm + gờ quanh hố
    float R = uCrat.y, e = uCrat.x * exp(-r * r / (R * R));
    g += e * 2. * q / (R * R);
    float x = r - 1.3 * R, wr = .35 * R, er = .5 * uCrat.x * exp(-x * x / (wr * wr));
    g += er * (-2. * x / (wr * wr)) * q / r;
  }
  if (uCrat.z > 0.) {                                   // vành vương miện mỏng
    float x = r - uCrat.w, ec = uCrat.z * exp(-x * x / .0036);
    g += ec * (-2. * x / .0036) * q / r;
  }
  return g;
}
// ánh sáng 1 điểm trên mặt nước, chỉ tính môi trường. Vòm đèn trần chỉ soi được sườn gợn nghiêng về máy quay (2 cung
// trước/sau elip). Hai đầu elip (sườn nghiêng sang ngang) có thêm 2 hộp đèn hắt hai bên như studio chụp giọt nước –
// trái là đèn chính, phải đèn phụ, cả hai mờ hơn vòm → vòng gợn liền cả vòng mà vẫn rõ hướng sáng: mỗi đỉnh sóng
// 1 sườn sáng, 1 sườn mờ, khe tối ở giữa → nổi khối. Mặt hồ phẳng vẫn đen tuyệt đối.
float waterEnv(vec2 g, vec3 rd){
  vec3 n = normalize(vec3(-g.x, 1., -g.y)), R = reflect(rd, n);
  float side = (.12 * smoothstep(.09, .38, g.x) + .05 * smoothstep(.09, .38, -g.x)) * (1. - .8 * smoothstep(.08, .3, abs(g.y)));
  return fres(dot(n, -rd)) * (envI(R) + domeW(R)) + side;
}
float motes(vec3 ro, vec3 rd){                          // bụi lơ lửng ngoài vùng nét → đốm nhoè trôi lên khi camera hạ
  if (uMoteA <= 0.) return 0.;
  float acc = 0.;
  for (int L = 0; L < 3 + uZ; L++){
    float fl = float(L);
    float zl = L == 0 ? -6.8 : (L == 1 ? -3.2 : 6.);
    float tl = (zl - ro.z) / rd.z;
    if (tl <= 0.) continue;
    vec3 P = ro + rd * tl;
    if (P.y < .05) continue;
    float cs = L == 0 ? 1.1 : (L == 1 ? .7 : 1.3);
    vec2 q = P.xy / cs + fl * 7.3, id = floor(q), f = fract(q);
    if (hash12(id + fl * 13.1) > .18) continue;
    vec2 c = vec2(hash12(id + 3.7), hash12(id + 9.2)) * .7 + .15;
    float rw = .012 + .5 * abs(1. / tl - 1. / uDof.y) * uDof.z;
    float rr = rw / cs;
    acc += smoothstep(rr, rr * .7, length(f - c)) * (.6 + .4 * hash12(id + 5.5)) * min(1., .0009 / (rw * rw));
  }
  return acc * uMoteA;
}
float introL(vec2 p){
  vec3 ro = uCP;
  vec3 rd = normalize(uCF * uFoc + uCR * (p.x - uRes.x * .5) - uCU * (p.y - uRes.y * .5));
  float best = 1e9, col = 0.;
  float td = marchDrop(ro, rd);
  if (td > 0.) { vec3 P = ro + rd * td; best = td; col = shadeDrop(P, nDrop(P), rd); }
  float tj = marchJet(ro, rd);
  if (tj > 0. && tj < best) { vec3 P = ro + rd * tj; best = tj; col = shadeBody(P, nJet(P), rd, vec3(0., P.y, 0.)); }
  float tw = rd.y < 0. ? -ro.y / rd.y : -1.;
  if (tw > 0. && tw < best) {
    vec3 P = ro + rd * tw;
    float sg = uDof.x * abs(tw - uDof.y) / uDof.y;
    vec2 g = surfG(P.xz, sg);
    vec3 n = normalize(vec3(-g.x, 1., -g.y)), R = reflect(rd, n);
    float L = waterEnv(g, rd), o = -1.;
    float tr = marchDrop(P + R * .002, R);               // bóng giọt nước / cột nước trên mặt nước
    if (tr > 0.) { vec3 Q = P + R * (tr + .002); o = shadeDrop(Q, nDrop(Q), R); }
    else {
      float tjr = marchJet(P + R * .002, R);
      if (tjr > 0.) { vec3 Q = P + R * (tjr + .002); o = shadeBody(Q, nJet(Q), R, vec3(0., Q.y, 0.)); }
    }
    // độ sâu trường ảnh như ống macro: vùng ngang chỗ lấy nét (tâm gợn, 2 đầu elip) sắc nét, cung gần/xa nhoè mềm dần
    // → mắt đọc ra chiều sâu. Lấy mẫu ánh sáng trên đĩa nhoè (elip trên mặt nước), xoay ngẫu nhiên theo pixel.
    // Bóng giọt / cột nước trong nước là ảnh ảo nằm xa ngang chỗ lấy nét → giữ nét.
    float bp = min(uWB * abs(1. / tw - 1. / uDof.y), 12.);
    if (o >= 0.) L += fres(dot(n, -rd)) * (o - envI(R) - domeW(R));
    else if (bp > .7 && uAge.x > 0.) {
      vec2 ax = vec2(1., 1. / max(-rd.y, .08)) * bp * tw / uFoc;
      if (length(P.xz) > 3. * uAge.x + .6 + max(ax.x, ax.y)) ax = vec2(0.);   // ngoài vùng có gợn: nước phẳng, khỏi lấy mẫu
      float rot = 6.2832 * hash12(p);
      if (ax.x > 0.) {
        for (int i = 1; i < 8 + uZ; i++){
          float fi = float(i), rr = sqrt((fi + .5) / 8.), an = fi * 2.39996 + rot;
          vec2 q = P.xz + ax * rr * vec2(cos(an), sin(an));
          L += waterEnv(surfG(q, sg), rd);
        }
        L /= 8.;
      }
    }
    col = L * exp(-max(tw - 14., 0.) * .06);
  }
  return col + motes(ro, rd);
}

