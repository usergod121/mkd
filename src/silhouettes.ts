// Registration space of rain-forge and rain-letter. The small plates use
// the same normalized coordinates. Channels keep overlapping props separate.
export function silhouettes(gl: WebGLRenderingContext, program: WebGLProgram) {
  const canvas = document.createElement("canvas");
  canvas.width = 1672;
  canvas.height = 941;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "black";
  c.fillRect(0, 0, 1672, 941);
  c.globalCompositeOperation = "lighter";
  function shape(channel: string, path: string) {
    c.fillStyle = channel;
    c.fill(new Path2D(path));
  }
  shape(
    "#f00",
    `M848 826 Q849 815 856 810 L900 750 Q903 746 917 746
 L952 713 Q964 705 977 714 Q990 723 988 738 L979 768
 L1004 771 Q1038 781 1077 781 Q1294 816 1516 859
 Q1550 864 1561 876 Q1575 902 1553 940 L1450 942
 Q1257 896 1012 844 L946 839 L927 871 Q924 882 910 881
 L856 878 Q847 877 847 869 Z`,
  );
  // Individual hanging leaves. The stems and the pigeonholes stay fixed.
  for (const leaf of [
    "M534 31 Q568 21 587 55 Q604 87 584 125 Q571 95 552 84 Q525 56 534 31Z",
    "M596 147 Q638 139 645 189 Q649 211 630 244 Q628 226 615 217 Q588 193 596 147Z",
    "M686 58 Q731 43 744 93 Q751 126 734 157 Q714 120 699 108 Q681 83 686 58Z",
    "M598 307 Q628 289 642 329 Q650 347 641 377 Q636 363 615 356 Q596 337 598 307Z",
    "M550 404 Q527 408 532 447 Q531 463 544 488 Q550 470 565 460 Q581 422 550 404Z",
    "M554 404 Q579 389 591 414 Q600 437 585 469 Q581 456 567 445Z",
    "M561 239 Q587 216 607 250 Q607 274 582 301 Q585 288 562 280 Q549 265 561 239Z",
  ])
    shape("#00f", leaf);
  shape(
    "#00f",
    "M624 657 Q671 657 721 666 L720 670 L623 686 Q616 667 604 665Z",
  );
  const tex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, wrap, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program, "cutouts"), 1);
  gl.activeTexture(gl.TEXTURE0);
  return tex;
}
