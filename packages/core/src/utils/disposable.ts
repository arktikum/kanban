export interface Disposable {
  dispose(): void
}

export function disposable(fn: () => void): Disposable {
  return {
    dispose() {
      fn()
    },
  }
}

export function composite(...disposables: readonly Disposable[]): Disposable {
  return {
    dispose() {
      for (const disposable of disposables) {
        disposable.dispose()
      }
    },
  }
}
