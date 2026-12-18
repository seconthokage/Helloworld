/** Thrown by the service layer when the current actor lacks the right to do something (Phase 6: RLS / edge function 403). */
export class ForbiddenError extends Error {
  readonly code = 'forbidden'
  constructor(message = 'forbidden') {
    super(message)
    this.name = 'ForbiddenError'
  }
}

export type InvitationInvalidReason = 'not_found' | 'revoked' | 'expired' | 'used'

export class InvitationInvalid extends Error {
  readonly code = 'invitation_invalid'
  readonly reason: InvitationInvalidReason
  constructor(reason: InvitationInvalidReason) {
    super(`invitation_${reason}`)
    this.reason = reason
    this.name = 'InvitationInvalid'
  }
}

/** Business-rule failure with an i18n-able code (e.g. 'duplicate_invitation'); UI maps code -> message. */
export class RuleError extends Error {
  readonly code: string
  constructor(code: string) {
    super(code)
    this.code = code
    this.name = 'RuleError'
  }
}
