import { useState } from 'react'
import { EyeIcon, EyeOffIcon } from './Icons'

export default function PasswordInput({ className = 'ferrari-input-dark', ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        className={`${className} pr-11`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute right-0 top-0 h-full px-3.5 inline-flex items-center justify-center text-ferrari-body hover:text-white transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-ferrari-yellow focus-visible:outline-offset-[-2px]"
      >
        {visible ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
      </button>
    </div>
  )
}
