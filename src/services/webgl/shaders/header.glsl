#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform float uDpr, uT, uRT, uCell, uGap, uFlat, uGrain, uInk;
uniform int uMode, uSty; uniform sampler2D uGly; uniform float uGlyN, uSplit;   // kiểu vẽ · atlas ký tự ASCII ·
                                                     // thanh so sánh (x, px CSS; bên phải: ảnh liền mạch chưa phủ kiểu vẽ)
uniform vec3 uWhite;
uniform int uZ;   // luôn 0 (không đặt): vòng lặp chạy tới N + uZ → trình dịch HLSL (Windows) không trải vòng lặp ra,
                  // dịch nhanh hơn nhiều (cảnh vách đá: 92 s → 7 s trên máy thử); kết quả vẽ không đổi
// hero
uniform sampler2D uFg, uM1, uM2, uM3;
uniform vec3 uFit, uZoomH, uSun; uniform vec2 uCam;
uniform vec4 uRip[16]; uniform int uRipN;
// lặn: cá nhảy (toạ độ ảnh, dài px ảnh, hướng) · (khoảng cách, pha đuôi, –, hiện) · giọt bắn (X, Y lúc ra khỏi nước,
// thời gian từ lúc ra, khoảng cách) + vận tốc phóng · 2 đám bụi nước (x, y, cao px, tuổi) · (sóng lăn tăn khi zoom sát,
// làm tối mép trái cho chữ, –, –) · mép nước khi lặn qua (y màn hình, bật, thời gian, độ gợn)
// (bản này không có cảnh lặn → các giá trị trên thành hằng 0, trình dịch bỏ luôn phần code đó; bản có lặn: index_v9.html)
const vec4 uFish = vec4(0.), uFish2 = vec4(0.), uDrp = vec4(0.), uDv = vec4(0.), uPl = vec4(0.), uDrb = vec4(0.);
const vec4 uSpl[2] = vec4[2](vec4(0.), vec4(0.)); const vec2 uDrv = vec2(0.);
uniform vec4 uRW[20], uRW2[20];                                      // phổ sóng ngẫu nhiên khi zoom sát: (k, hướng, độ dốc) · (ω, pha, bước sóng, –)
// dưới nước: video (khớp khung, mức đen / trắng / kênh màu / hiện), cá bơi xa (x, y, dài px, hướng) · (pha đuôi,
// độ rõ, độ uốn, –), bọt khí (tuổi, độ dày), làm tối toàn cảnh
uniform sampler2D uVid; uniform vec4 uVFit, uVLv, uBub; const vec4 uFU = vec4(0.), uFV = vec4(0.); const float uDark = 0.;
uniform sampler2D uVidP, uVidF; uniform vec4 uVMix, uVFitF, uTorch;   // khung video trước · khung giữ ở chỗ nối vòng lặp ·
                       // (nội suy, độ đậm lớp cũ) · khớp khung lớp cũ · đèn con trỏ (x, y, độ sáng, bán kính px)
const float uRaw = 0.;                                                  // 1: xuất độ sáng thô, không lưới chấm (JS chấm điểm chỗ cá nhảy)
// vẽ 2 lượt lúc zoom sát (biển phủ kín khung): lượt 1 dựng biển ở ~1,5 px CSS / mẫu vào uScn (độ sáng, độ ấm, phần
// sáng vượt 1), lượt 2 lấy lại (nội suy) rồi phủ lưới chấm ở độ phân giải thật
const int uPass = 0; uniform sampler2D uScn; uniform vec2 uScnK;
uniform vec4 uSch[28], uSch2[28], uSch3[28], uSchB;   // đàn cá nhỏ: (x, y, hướng, dài px) · (loé sườn, pha đuôi, độ rọi,
                                                      // hiện) · (hướng tới nguồn sáng, nằm sau sứa) · khung bao cả đàn
// intro
uniform vec3 uCP, uCF, uCR, uCU; uniform float uFoc, uMoteA;
uniform vec4 uDrop, uJet, uCrat, uAge; uniform vec3 uDef, uAmp, uDof; uniform float uWB;

float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float lum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }

