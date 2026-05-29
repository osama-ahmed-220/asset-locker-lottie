export class AssetError extends Error {
  constructor(
    message: string,
    public override readonly cause?: unknown,
  ) {
    super(message)
    this.name = 'AssetError'
  }
}

export class NotFoundError extends AssetError {
  constructor(entity: string, id: string) {
    super(`${entity} ${id} not found`)
    this.name = 'NotFoundError'
  }
}

export class ValidationError extends AssetError {
  constructor(
    message: string,
    public readonly issues?: unknown,
  ) {
    super(message)
    this.name = 'ValidationError'
  }
}

export class DuplicateError extends AssetError {
  constructor(public readonly contentHash: string) {
    super(`asset with hash ${contentHash} already exists`)
    this.name = 'DuplicateError'
  }
}

export class ForbiddenError extends AssetError {
  constructor(message = 'forbidden') {
    super(message)
    this.name = 'ForbiddenError'
  }
}
