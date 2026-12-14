/* ============================ DƯỚI NƯỚC ============================ */
// video thật lên tông y như tools/video_preview.html: độ sáng "dưới nước" (lấy thêm kênh màu mạnh nhất vì nước xanh
// đậm có độ chói thấp), điểm đen / trắng tự cân theo từng khung (JS), vai mềm cho chỗ chói khỏi cháy thành mảng
// bộ nhớ khung (unit 9): mỗi lớp là độ sáng của 1 khung video (12,5 khung/s) · uVA: lớp trước, lớp sau, tỉ lệ trộn, bật
uniform mediump sampler2DArray uVidA; uniform vec4 uVA;
float vidG(vec3 v){ return max(lum(v), uVLv.z * max(v.b, max(v.r, v.g))); }
float vidToneG(float g){
  float x = max(g - uVLv.x, 0.) / max(uVLv.y - uVLv.x, .05);
  x = x < .7 ? x : .7 + .3 * (1. - exp((.7 - x) / .3));
  return pow(x, .85);
}
float vidTone(vec3 v){ return vidToneG(vidG(v)); }
// mép khung video tan vào nước tối (khung cắt được phép lố ra ngoài mép video: màn dọc thu video lại / bám theo sứa)
float vidEdge(vec2 q){ return smoothstep(0., .08, q.y) * (1. - smoothstep(.92, 1., q.y)) * smoothstep(0., .04, q.x) * (1. - smoothstep(.96, 1., q.x)); }
float vidL(vec2 p){
  vec2 q = p * uVFit.xy + uVFit.zw;
  float g;
  if (uVA.w > .5)                                                      // phát qua lại từ bộ nhớ: nội suy giữa 2 lớp theo giờ
    g = mix(texture(uVidA, vec3(q, uVA.x)).r, texture(uVidA, vec3(q, uVA.y)).r, uVA.z);
  else {
    vec3 v = texture(uVid, q).rgb;
    if (uVMix.x < 1.) v = mix(texture(uVidP, q).rgb, v, uVMix.x);      // nội suy giữa 2 khung video (25 khung/s → mượt)
    g = vidG(v);
  }
  float L = vidToneG(g) * vidEdge(q);
  if (uVMix.y > 0.) {                                                  // chỗ nối vòng lặp (kiểu cũ): khung cũ tan dần
    vec2 qf = p * uVFitF.xy + uVFitF.zw;
    L = mix(L, vidTone(texture(uVidF, qf).rgb) * vidEdge(qf), uVMix.y);
  }
  return L;
}
// bọt khí sau cú lặn: lúc ống kính vừa chìm là màn bọt li ti trắng xoá, tan nhanh thành từng đám bọt nổi lên (đám dày
// đám thưa, thưa dần). 3 lớp: sát ống kính (to, nhoè, nổi nhanh), giữa, xa (li ti = đốm sáng). Bọt dưới nước sáng ở
// mép (phản xạ toàn phần), mép trên hứng sáng từ mặt nước nên sáng hơn; bọt to dẹt lại và rung khi nổi
float bubbles(vec2 p, float a){
  float B = 0.;
  for (int k = 0; k < 3 + uZ; k++){
    float fk = float(k), cs = k == 0 ? 130. : k == 1 ? 54. : 22.;
    float cx = floor(p.x / cs), rs = hash12(vec2(cx, 5.3 + fk));
    float y = p.y + (k == 0 ? 360. : k == 1 ? 200. : 120.) * (.7 + .6 * rs) * a;      // nổi lên (px/s)
    vec2 id = vec2(cx, floor(y / cs));
    float cl = vnoise(id * cs / 240. + vec2(fk * 3.1, 1.7));                            // đám bọt
    float dens = (k == 0 ? .45 : k == 1 ? .6 : .85) * exp(-a / (k == 0 ? .45 : k == 1 ? .9 : 1.7)) * smoothstep(.3, .75, cl);
    float h = hash12(id + 17.3 * fk);
    if (h > dens) continue;
    float R = cs * (k == 0 ? .14 + .18 * hash12(id + 2.2) : k == 1 ? .07 + .13 * hash12(id + 2.2) : .05 + .1 * hash12(id + 2.2));
    vec2 c = (id + .5) * cs + (vec2(hash12(id + 4.1), hash12(id + 8.3)) - .5) * (cs - 2.6 * R);
    c.x += .18 * R * sin(a * (7. + 5. * h) + h * 40.);
    vec2 d = (vec2(p.x, y) - c) / R;
    d.y *= k == 2 ? 1. : 1.15 + .12 * sin(a * (13. + 6. * h) + h * 9.);                // bọt to dẹt, rung
    d.x *= 1. + .06 * sin(atan(d.y, d.x) * 3. + a * 11. + h * 5.);                    // méo nhẹ, không tròn xoe
    float r = length(d);
    if (r > 1.4) continue;
    float bl = k == 0 ? .4 : k == 1 ? .16 : .3;                                       // sát ống kính: nhoè
    float body = 1. - smoothstep(1. - bl, 1. + bl, r);
    float top = .45 + .55 * clamp(-d.y / max(r, .01), 0., 1.);
    B += k == 2 ? .7 * body * (.6 + .4 * h) : body * (.6 * smoothstep(.35, .95, r) * top + .12) * (k == 0 ? .8 : 1.);
  }
  return B;
}
// tuyết biển (vụn hữu cơ lơ lửng trong nước): chỉ hiện ra trong vệt đèn con trỏ. 3 lớp xa → gần: hạt to dần, chìm nhanh
// dần, trôi ngang chậm theo dòng; lớp sát ống kính nhoè (to, mềm). Hạt sáng ≥ 0,9 mới thành đốm sắc nét (mức sáng ≥ .8 là
// tô kín, không theo lưới chấm) – hạt mờ hơn rơi lọt giữa các chấm lưới thì mất
float snow(vec2 p, float t){
  float S = 0.;
  for (int k = 0; k < 3 + uZ; k++){
    float fk = float(k), cs = 26. + 24. * fk;
    vec2 q = p - vec2(5. * sin(t * .23 + fk * 2.1) + 3. * t, (4. + 5. * fk) * t);
    vec2 id = floor(q / cs), f = q - id * cs;
    float h = hash12(id + fk * 31.7);
    if (h > .7) continue;
    vec2 c = (vec2(hash12(id + 3.1 + fk), hash12(id + 7.7 + fk)) * .8 + .1) * cs;
    float r = .6 + (.5 + 1.2 * fk) * hash12(id + 9.2), bl = .5 + .9 * fk;
    S += (1. - smoothstep(r - bl, r + bl, length(f - c))) * (.45 + .55 * hash12(id + 5.5)) * (1. - .25 * fk);
  }
  return S;
}
float oceanL(vec2 p){
  vec2 sp = p / uRes;
  float L = .02 + .1 * pow(max(1. - sp.y, 0.), 2.);                   // video chưa tải: nước sâu tối, hơi sáng phía trên
  if (uVLv.w > 0.) L = mix(L, vidL(p), uVLv.w);
  // đèn theo con trỏ (như đèn pin thợ lặn rọi từ phía ống kính): chỗ được rọi sáng thêm, nước hửng lên chút (tán xạ) và
  // hiện ra tuyết biển lơ lửng
  if (uTorch.z > 0.) {
    vec2 dq = (p - uTorch.xy) / uTorch.w;
    float tl = uTorch.z * exp(-dot(dq, dq));
    if (tl > .003) L = L * (1. + .6 * tl) + tl * (.2 + 1.4 * snow(p, uRT));
  }
  // đàn cá con quanh con sứa (chuyển động tính ở JS): thân thoi, đuôi chẻ, quẫy. Lưng sẫm, bụng sáng hơn, dải bạc giữa
  // sườn hắt ánh đèn (loé lên khi cá nghiêng mình), mép lưng hứng đèn trên cao; cá gần ống kính nhoè, cá xa mờ; cá sau
  // sứa chỉ thấy qua thân sứa trong suốt (sứa tự sáng nên chỉ tối đi chút chỗ cá bơi qua phía sau)
  if (p.x > uSchB.x && p.x < uSchB.z && p.y > uSchB.y && p.y < uSchB.w) {
    for (int i = 0; i < 28 + uZ; i++){
      vec4 A = uSch[i], B = uSch2[i], C = uSch3[i];
      if (B.w <= 0.) continue;
      vec2 dq = p - A.xy;
      float bl = abs(C.z), R = max(.6, .14 / C.w) * A.w + bl + 2.;
      if (dot(dq, dq) > R * R) continue;
      vec2 dd = vec2(cos(A.z), sin(A.z));
      vec2 l = vec2(dot(dq, dd), (dq.y * dd.x - dq.x * dd.y) * C.w) / A.w;     // dọc thân (mõm ở +.5) · ngang thân (C.w: co ngắn)
      float tx = clamp(.25 - l.x, 0., .8);
      l.y -= .15 * tx * tx * sin(B.y - 7. * l.x);                                 // quẫy: thân uốn mạnh dần về đuôi
      float bx = (l.x - .03) / .44;
      float hb = .115 * sqrt(max(1. - bx * bx, 0.)) * (1. - .4 * smoothstep(.1, -.4, l.x));   // thân thoi thon về đuôi
      float db = abs(l.y) - hb;
      float tl2 = -.4 - l.x;                                                      // vây đuôi chẻ đôi sau cuống đuôi
      float dtl = tl2 > 0. && tl2 < .15 ? abs(abs(l.y) - .7 * tl2) - .02 : 1.;
      float aa = (.8 + bl) * C.w / A.w, m = 1. - smoothstep(-aa, aa, min(db, dtl));
      if (m <= .002) continue;
      float hn = max(hb, .015), ay = abs(l.y) / hn;                               // 0 giữa thân → 1 mép thân
      float ud = -l.y * clamp(dd.x * 4., -1., 1.) / hn;                            // +1 mép lưng · −1 mép bụng (lưng hướng lên)
      float sl = 1. - smoothstep(0., .45, abs(ud + .1));                           // dải bạc (đường bên) giữa sườn
      float bk = smoothstep(.15, .85, ud);                                         // lưng sẫm
      float spc = .25 + .35 * C.x + .9 * B.x;                                      // vảy bạc hắt sáng: nghiêng mình chậm / ngoặt → loé
      float Lf = B.z * (.22 + .25 * (1. - bk) + spc * (.35 * (1. - bk) + .5 * sl)) + C.y * (1. - bk) * (.15 + .45 * sl * (.5 + .5 * C.x + B.x));
      Lf += .3 * L * smoothstep(.7, 1., ay);                                       // trước nền sứa sáng: ngược sáng → viền sáng
      Lf *= tl2 > 0. ? .55 : 1.;                                                   // vây đuôi mỏng, trong
      float a = m * B.w;
      L = C.z < 0. ? mix(L, max(L * .75, Lf), a) : mix(L, Lf, a);
    }
  }
  // cá ngừ lao xuống qua màn bọt (mất hút khi bọt tan): bóng tối, lưng hứng ánh sáng rọi từ trên
  if (uFV.y > 0.) {
    vec2 dq = p - uFU.xy;
    if (dot(dq, dq) < .55 * uFU.z * uFU.z) {
      vec2 dd = vec2(cos(uFU.w), sin(uFU.w)), nn = vec2(-dd.y, dd.x);
      vec2 l = vec2(dot(dq, dd), dot(dq, nn)) / uFU.z;
      l.y -= uFV.z * pow(max(.25 - l.x, 0.) / .9, 2.) * sin(uFV.x - 6. * l.x);   // thân uốn khi quẫy (sóng uốn chạy về đuôi)
      vec2 f = fishSD(l, uFV.x);
      float aa = 1.2 / uFU.z, m = 1. - smoothstep(-aa, aa, min(f.x, f.y));
      if (m > .001) {
        const float e = .012;
        vec2 gn = normalize(vec2(fishSD(l + vec2(e, 0.), uFV.x).x - f.x, fishSD(l + vec2(0., e), uFV.x).x - f.x) + 1e-5);
        float top = clamp(dot(gn, vec2(-dd.y, -nn.y)), 0., 1.) * exp(min(f.x, 0.) / .05);
        float Lf = mix(.03 + .25 * top, .12, (1. - smoothstep(-aa, aa, f.y)) * smoothstep(-aa, aa, f.x));
        L = mix(L, Lf, m * uFV.y);
      }
    }
  }
  // màn bọt trắng xoá lúc ống kính chìm (= lúc loé sáng) + bọt khí. uBub.z / .w (JS): độ đậm bọt khí / màn bọt – giữ
  // trắng tới lúc chìm hẳn rồi mây bọt thưa dần, rách ra từng mảng, lộ ra cảnh sứa bên dưới
  if (uBub.y > 0. && uBub.x > 0.) {
    float a = uBub.x, th = 1. - uBub.w;
    vec2 w = vec2(p.x, p.y + 260. * a) / 85.;
    float n1 = vnoise(w + 1.6 * vec2(vnoise(w * 1.7 + 3.1), vnoise(w * 1.7 - 5.3)) + vec2(0., .8 * a));
    float n2 = vnoise(vec2(p.x, p.y + 420. * a) / 31. + 6.2);
    float fo = smoothstep(.15 + .7 * th, .95 + .25 * th, .65 * n1 + .35 * n2);
    L += uBub.y * (uBub.z * bubbles(p, a) + uBub.w * (.3 + 1.5 * fo));
  }
  return L;
}

