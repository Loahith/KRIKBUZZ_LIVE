import { Compass } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import styles from './NotFound.module.css';

export function NotFound() {
  return (
    <Card padding="lg" className={styles.card}>
      <span className={styles.iconBox} aria-hidden="true">
        <Compass size={26} strokeWidth={2} />
      </span>
      <h1 className={styles.title}>Page not found</h1>
      <p className={styles.text}>
        That route does not exist in Krikbuzz Live. Return to the Home screen
        to continue browsing.
      </p>
      <Button to="/" variant="primary" size="md">
        Go to Home
      </Button>
    </Card>
  );
}
