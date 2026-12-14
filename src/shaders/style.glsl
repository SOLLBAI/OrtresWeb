vec3 violet(float l){
  vec3 a = vec3(0.), b = vec3(.16, .09, .38), c = vec3(.55, .42, 1.), d = vec3(1.);
  return l < .35 ? mix(a, b, l / .35) : l < .75 ? mix(b, c, (l - .35) / .4) : mix(c, d, (l - .75) / .25);
}
// tông tím hồng của nắng chiều (dải chân trời, mặt trời, vệt nắng, viền ngược sáng); trời cao + bóng râm giữ tím lạnh
vec3 dusk(float l){
  vec3 a = vec3(0.), b = vec3(.22, .07, .33), c = vec3(.8, .4, .9), d = vec3(1., .9, .9);
  return l < .35 ? mix(a, b, l / .35) : l < .75 ? mix(b, c, (l - .35) / .4) : mix(c, d, (l - .75) / .25);
}
// ---- kiểu vẽ: cỡ ô (px CSS) – ký tự ASCII / khối ~ phông mono (rộng .6 cao), chấm braille, điểm dither
vec2 styCell(){ return uSty == 1 || uSty == 4 ? vec2(1.45, 2.4) * uCell : uSty == 2 ? vec2(.78 * uCell) : uSty == 3 ? vec2(max(1.5, .42 * uCell)) : vec2(uCell); }
const float BY16[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);   // Bayer 4×4
const float BR8[8] = float[8](0., 4., 6., 2., 3., 7., 5., 1.);       // braille: thứ tự bật 8 chấm (hàng × 2 + cột)
void main(){
  vec2 pf = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  // trừ chấm tròn, mỗi ô (ký tự / chấm braille / điểm dither) chỉ mang 1 độ sáng → dựng cảnh ngay tại tâm ô
  vec2 cs = styCell(), p = uSty == 0 || pf.x > uSplit ? pf : (floor(pf / cs) + .5) * cs;
  vec3 col;
  if (uMode == 0) col = vec3(introL(p));
  else if (uMode == 2) col = vec3(oceanL(p));
  else {
    // lặn qua mặt nước: mép nước dâng từ dưới lên hết khung hình (gợn chạy ngang). Dưới mép là cảnh dưới nước (méo nhẹ
    // vì khúc xạ sát mặt nước); ngay mép: vệt sáng của màng nước ôm ống kính + dải tối bên dưới
    float yl = uPl.y > 0. ? uPl.x + uPl.w * (14. * sin(.009 * p.x + 2.3 * uPl.z) + 7. * sin(.023 * p.x - 3.1 * uPl.z)
                                             + 4. * sin(.051 * p.x + 5. * uPl.z)) : 1e9;
    if (p.y > yl && uPass != 1) {
      float dy = p.y - yl;
      vec2 pr = p + vec2(10. * sin(.03 * p.y + 4. * uPl.z), -18.) * exp(-dy / 60.);
      float hl = vnoise(vec2(p.x / 34., uPl.z * 3.)) * vnoise(vec2(p.x / 11. + 7., uPl.z * 5.));
      col = vec3(oceanL(pr) * (1. - .6 * exp(-dy / 34.)) + (.25 + 2.2 * hl) * exp(-dy * dy / 50.));
    } else {
      if (uPass == 2) {
        vec4 sc = texture(uScn, vec2(p.x * uScnK.x, 1. - p.y * uScnK.y));
        col = vec3(sc.r + sc.b); gWarm = sc.g;
        // quanh con cá (đuôi, vây mỏng 1–2 px): dựng lại ở độ phân giải thật, hoà dần ra vùng biển dựng thưa
        if (uFish.z > 0.) {
          vec2 q0 = uZoomH.yz + (p - uFit.yz) / uFit.x / uZoomH.x;
          vec2 qb = q0 - (PD - max(q0.y - HOR, 0.) / (FOC * 26.)) * KP * uCam;
          float hw = 1. - smoothstep(.72, .95, length(qb - uFish.xy) / uFish.z);
          if (hw > 0.) { float gw = gWarm; vec3 c2 = hero(p); col = mix(col, c2, hw); gWarm = mix(gw, gWarm, hw); }
        }
      } else col = hero(p);
      if (uPass == 1) { float l = lum(col); o = vec4(min(l, 1.), gWarm, clamp(l - 1., 0., 1.), 1.); return; }
      col *= 1. - .5 * exp(-(yl - p.y) / 7.);                                     // màng nước sát mép: tối lại
    }
  }
  col *= 1. - uDark;
  float wd = length(p - uWhite.yz) / (length(uRes) * .6);
  float wa = clamp(uWhite.x * 1.7 - wd * .7, 0., 1.);
  col = mix(col, vec3(1.), wa);
  gWarm *= 1. - wa;                                     // màn trắng chuyển cảnh giữ trắng tinh như intro
  if (uGrain > 0.) col *= 1. + (hash12(p + fract(uRT * 7.13) * 413.) - .5) * uGrain * (uSty == 0 ? 1. : .3);   // hạt phim nhẹ
  // tông tím Ortres cho cả intro lẫn hero: đen → tím đậm → tím sáng → trắng
  float L0 = clamp(lum(col), 0., 1.);
  if (uRaw > 0.) { o = vec4(vec3(L0), 1.); return; }
  col = violet(L0);
  if (gWarm > 0.) col = mix(col, dusk(L0), gWarm);
  // ---- phủ kiểu vẽ lên ảnh đã lên tông. Chấm tròn: halftone 45°, chấm to / nhỏ theo độ sáng (intro, uInk = 1: cỡ chấm
  // theo độ sáng của cảnh, mực tím đều → nét như ảnh in lưới; trên trang, uInk = 0: theo độ sáng sau khi lên tông,
  // chấm mang màu ảnh). Các kiểu còn lại như bộ tạo ASCII: mỗi ô 1 ký tự / chấm braille / điểm dither / khối ░▒▓█
  if (pf.x > uSplit) { o = vec4(mix(col, vec3(1.), uFlat), 1.); return; }   // bên phải thanh so sánh: ảnh liền mạch
  float L =mix(clamp(lum(col), 0., 1.), L0, uInk), aa = .8 / (uCell * uDpr), m;
  vec3 ink = mix(col, violet(mix(.6, 1., L)), uInk), bg = col * uGap;
  if (uSty == 0) {
    vec2 hq = mat2(.7071, .7071, -.7071, .7071) * pf / uCell;
    float d = length(fract(hq) - .5), r = .74 * sqrt(L);
    m = (1. - smoothstep(r - aa, r + aa, d)) * min(1., r * r / (aa * aa));   // chấm nhỏ hơn 1px: giữ đúng độ sáng
    m = max(m, smoothstep(.8, 1., L));
  } else {
    vec2 cu = fract(pf / cs), ci = floor(pf / cs);
    float e = mix(.55, 1., L), aw = .9 / (cs.x * uDpr);
    ink = mix(violet(e), dusk(e), gWarm);                // mực: tím sáng → trắng theo độ sáng ô (footer giữ ánh chiều)
    bg *= .5;
    if (uSty == 1) {                                     // ASCII: độ sáng → ký tự trong dãy " .:-=+*#%@" (atlas, JS)
      float gi = min(floor(L * uGlyN), uGlyN - 1.);
      m = textureLod(uGly, vec2((gi + cu.x) / uGlyN, cu.y), log2(max(64. / (cs.y * uDpr), 1.))).r;
    } else if (uSty == 2) {                              // braille: ký tự 2×4 chấm (+1 cột, 1 hàng trống giữa các ký tự);
      vec2 k = mod(ci, vec2(3., 5.));                    // chấm bật khi ô sáng hơn ngưỡng riêng của nó (8 mức rải đều)
      float th = (BR8[int(min(k.y, 3.)) * 2 + int(min(k.x, 1.))] + .5) / 8.;
      m = k.x < 2. && k.y < 4. ? step(th, L) * (1. - smoothstep(.36 - aw, .36 + aw, length(cu - .5))) : 0.;
    } else if (uSty == 3) {                              // dither 1-bit: ngưỡng Bayer 4×4, đúng 2 màu như màn hình cũ
      vec2 k = mod(ci, 4.);
      m = step((BY16[int(k.y) * 4 + int(k.x)] + .5) / 16., L);
      ink = mix(violet(.88), dusk(.88), gWarm); bg = vec3(0.);
    } else {                                             // khối ░▒▓█: tô 0–4 phần tư ô con (mẫu 2×2), chừa khe giữa các ô
      vec2 q = mod(floor(pf / max(1.25, .3 * uCell)), 2.);
      float b = q.y < .5 ? (q.x < .5 ? 0. : 2.) : (q.x < .5 ? 3. : 1.);
      m = step(b + .5, floor(L * 4.999)) * step(aw, cu.x) * step(aw * cs.x / cs.y, cu.y);
    }
  }
  o = vec4(mix(mix(bg, ink, m), vec3(1.), uFlat), 1.);
}