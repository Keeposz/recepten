CREATE TABLE `food_entry` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`date` text NOT NULL,
	`food` text NOT NULL,
	`name` text NOT NULL,
	`unit` text NOT NULL,
	`amount` real NOT NULL,
	`protein_g` real NOT NULL,
	`carbs_g` real NOT NULL,
	`fat_g` real NOT NULL
);
--> statement-breakpoint
INSERT INTO `food_entry` (`date`, `food`, `name`, `unit`, `amount`, `protein_g`, `carbs_g`, `fat_g`)
SELECT d.`date`, r.`slug`, r.`title`, 'portie', json_extract(i.`value`, '$.portions'),
	coalesce(r.`protein_g`, 0), coalesce(r.`carbs_g`, 0), coalesce(r.`fat_g`, 0)
FROM `log_day` d, json_each(d.`log`, '$.meals') m, json_each(m.`value`) i
JOIN `recipe` r ON r.`id` = json_extract(i.`value`, '$.recipeId')
WHERE json_extract(i.`value`, '$.portions') > 0;
--> statement-breakpoint
-- Rijst, pasta, brood en verdwenen of gewijzigde recepten: het verschil met het bewaarde dagtotaal.
INSERT INTO `food_entry` (`date`, `food`, `name`, `unit`, `amount`, `protein_g`, `carbs_g`, `fat_g`)
SELECT * FROM (
	SELECT d.`date`, 'basis:eerder', 'Eerder gelogd', 'keer', 1,
		d.`protein_g` - coalesce(sum(e.`protein_g` * e.`amount`), 0) AS p,
		d.`carbs_g` - coalesce(sum(e.`carbs_g` * e.`amount`), 0) AS c,
		d.`fat_g` - coalesce(sum(e.`fat_g` * e.`amount`), 0) AS f
	FROM `log_day` d LEFT JOIN `food_entry` e ON e.`date` = d.`date`
	GROUP BY d.`date`
) WHERE abs(p) + abs(c) + abs(f) > 0.001;
