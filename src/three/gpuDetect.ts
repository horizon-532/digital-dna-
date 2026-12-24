/**
 * Detects software WebGL rasterizers (SwiftShader, llvmpipe, softpipe, WARP)
 * from the WebGL renderer string so rendering cost (DPR, antialiasing, segments)
 * stays responsive on modest hardware without altering scene content or layout.
 */
let cachedSoftwareFlag: boolean | null = null;

export function isSoftwareWebGL(): boolean {
  if (cachedSoftwareFlag !== null) return cachedSoftwareFlag;
  if (typeof document === 'undefined') return false;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareFlag = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererInfo = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareFlag = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererInfo
    );
  } catch {
    cachedSoftwareFlag = false;
  }

  return cachedSoftwareFlag;
}

export function isWebGLAvailable(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const ok = Boolean(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}
