import type { WebGLFallbackProps } from '../types';

export function WebGLFallback({ checkResult }: WebGLFallbackProps) {
  return (
    <main className="webgl-fallback" role="alert" aria-live="polite">
      <h1>Trình duyệt không hỗ trợ WebGL</h1>
      <p>
        Ứng dụng Solar System Simulator yêu cầu WebGL để hiển thị đồ họa 3D. Trình duyệt của bạn
        hiện không hỗ trợ hoặc đã tắt WebGL.
      </p>
      <section className="webgl-fallback__panel" aria-labelledby="webgl-fallback-title">
        <h2 id="webgl-fallback-title">Hướng dẫn khắc phục</h2>
        <ul>
          <li>Cập nhật trình duyệt lên phiên bản mới nhất.</li>
          <li>Bật tăng tốc phần cứng trong cài đặt trình duyệt.</li>
          <li>Cập nhật driver card đồ họa.</li>
          <li>Thử sử dụng Chrome, Firefox hoặc Edge phiên bản mới nhất.</li>
        </ul>
      </section>
      {checkResult.renderer ? (
        <p className="webgl-fallback__renderer">GPU: {checkResult.renderer}</p>
      ) : null}
    </main>
  );
}
