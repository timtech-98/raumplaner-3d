export const cameraApi: { focus: (x: number, y: number, dist?: number, h?: number, from?: number[]) => void; reset: () => void } = {
  focus: () => {},
  reset: () => {},
}

// Für Tests in der Browser-Konsole: __raumplanerCamera.focus(x, y, abstand)
;(window as unknown as Record<string, unknown>).__raumplanerCamera = cameraApi
