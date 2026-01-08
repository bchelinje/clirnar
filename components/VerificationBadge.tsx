interface VerificationBadgeProps {
  type: 'identity' | 'background' | 'insurance' | 'full'
  verified: boolean
  showLabel?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export default function VerificationBadge({
  type,
  verified,
  showLabel = false,
  size = 'md',
}: VerificationBadgeProps) {
  const getIcon = () => {
    switch (type) {
      case 'identity':
        return '👤'
      case 'background':
        return '✓'
      case 'insurance':
        return '🛡️'
      case 'full':
        return '✓'
      default:
        return '✓'
    }
  }

  const getLabel = () => {
    switch (type) {
      case 'identity':
        return 'ID Verified'
      case 'background':
        return 'Background Checked'
      case 'insurance':
        return 'Insured'
      case 'full':
        return 'Verified'
      default:
        return 'Verified'
    }
  }

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'w-5 h-5 text-xs'
      case 'lg':
        return 'w-10 h-10 text-base'
      default:
        return 'w-7 h-7 text-sm'
    }
  }

  if (!verified) {
    return null
  }

  return (
    <div className="inline-flex items-center gap-2">
      <div
        className={`${getSizeClasses()} bg-gradient-to-br from-teal-500 to-cyan-500 rounded-full flex items-center justify-center text-white font-bold shadow-md`}
        title={getLabel()}
      >
        {getIcon()}
      </div>
      {showLabel && (
        <span className="text-sm font-semibold text-teal-700">{getLabel()}</span>
      )}
    </div>
  )
}

interface VerificationBadgesProps {
  identityVerified?: boolean
  backgroundCheckVerified?: boolean
  insuranceVerified?: boolean
  showLabels?: boolean
}

export function VerificationBadges({
  identityVerified = false,
  backgroundCheckVerified = false,
  insuranceVerified = false,
  showLabels = false,
}: VerificationBadgesProps) {
  const badges = [
    { type: 'identity' as const, verified: identityVerified },
    { type: 'background' as const, verified: backgroundCheckVerified },
    { type: 'insurance' as const, verified: insuranceVerified },
  ]

  const verifiedCount = badges.filter((b) => b.verified).length

  if (verifiedCount === 0) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full">
        <span className="text-sm text-gray-600">Not Verified</span>
      </div>
    )
  }

  if (!showLabels) {
    return (
      <div className="inline-flex items-center gap-1">
        {badges.map((badge) => (
          <VerificationBadge
            key={badge.type}
            type={badge.type}
            verified={badge.verified}
            size="sm"
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {badges.map((badge) =>
        badge.verified ? (
          <div key={badge.type} className="flex items-center gap-2">
            <VerificationBadge
              type={badge.type}
              verified={badge.verified}
              showLabel={true}
              size="sm"
            />
          </div>
        ) : null
      )}
    </div>
  )
}
