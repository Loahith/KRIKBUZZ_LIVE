import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import styles from './PlaceholderCard.module.css';

/**
 * Reusable placeholder panel for Stage 1 routes whose features arrive in later stages.
 */
export function PlaceholderCard({
  icon: Icon,
  title,
  description,
  plannedItems = [],
  stageLabel = 'Stage 1 Placeholder',
}) {
  return (
    <Card padding="lg" className={styles.card}>
      <div className={styles.iconBox} aria-hidden="true">
        {Icon && <Icon size={24} strokeWidth={2} />}
      </div>

      <div className={styles.body}>
        <Badge variant="sample">{stageLabel}</Badge>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.description}>{description}</p>

        {plannedItems.length > 0 && (
          <div className={styles.plannedBlock}>
            <p className={styles.plannedHeading}>Planned for future stages:</p>
            <ul className={styles.plannedList}>
              {plannedItems.map((item) => (
                <li key={item} className={styles.plannedItem}>
                  <span className={styles.bullet} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.actions}>
          <Button to="/" variant="secondary" size="sm">
            Back to Home
          </Button>
        </div>
      </div>
    </Card>
  );
}
