-- Find schedules with lecturer_id that don't exist in class_lecturers
SELECT 
    s.schedule_id,
    s.class_id,
    s.lecturer_id,
    c.class_code,
    u.full_name as lecturer_name
FROM schedules s
INNER JOIN classes c ON s.class_id = c.class_id
INNER JOIN users u ON s.lecturer_id = u.user_id
WHERE s.lecturer_id IS NOT NULL
AND NOT EXISTS (
    SELECT 1 FROM class_lecturers cl
    WHERE cl.class_id = s.class_id
    AND cl.lecturer_id = s.lecturer_id
    AND cl.is_active = 1
)
ORDER BY s.schedule_id DESC
LIMIT 20;
