import { useRef } from 'react';
import styles from './OtpInput.module.css';

const OTP_LENGTH = 6;

/**
 * Accessible 6-digit numeric OTP input supporting auto-advance, backspace, arrow keys, and paste.
 */
export function OtpInput({ value = '', onChange, error, disabled = false, label = 'Verification code' }) {
  const inputRefs = useRef([]);
  const digits = Array.from({ length: OTP_LENGTH }, (_, index) => value[index] || '');

  function emit(nextDigits) {
    onChange(nextDigits.join('').slice(0, OTP_LENGTH));
  }

  function handleChange(index, event) {
    const raw = event.target.value.replace(/\D/g, '');
    if (!raw) {
      const next = [...digits];
      next[index] = '';
      emit(next);
      return;
    }

    const next = [...digits];
    if (raw.length > 1) {
      raw
        .slice(0, OTP_LENGTH)
        .split('')
        .forEach((char, offset) => {
          next[offset] = char;
        });
      emit(next);
      const targetIndex = Math.min(raw.length, OTP_LENGTH - 1);
      inputRefs.current[targetIndex]?.focus();
      return;
    }

    next[index] = raw;
    emit(next);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) {
      return;
    }
    event.preventDefault();
    const next = Array.from({ length: OTP_LENGTH }, (_, i) => pasted[i] || '');
    emit(next);
    const targetIndex = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[targetIndex]?.focus();
  }

  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      <div className={styles.grid} role="group" aria-label={label}>
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
            aria-invalid={Boolean(error)}
            value={digit}
            disabled={disabled}
            onChange={(event) => handleChange(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={handlePaste}
            className={`${styles.box} ${error ? styles.hasError : ''}`}
          />
        ))}
      </div>
      {error && (
        <p className={styles.errorText} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
