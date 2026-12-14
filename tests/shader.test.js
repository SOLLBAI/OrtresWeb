import { describe, expect, it } from 'vitest';
import { FS } from '../src/services/webgl/shader.js';

describe('shader', () => {
  // programs.js compiles three programs by replacing this exact line with a constant uMode.
  it('declares uMode in the line programs.js replaces, exactly once', () => {
    expect(FS.split('uniform int uMode, uSty;').length - 1).toBe(1);
  });

  it('has one main()', () => {
    expect(FS.match(/\bvoid main\s*\(/g)).toHaveLength(1);
  });
});
