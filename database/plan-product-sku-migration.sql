-- MySQL 8+. Stop the application and back up the database before upgrading.
-- Run this query in the existing schema BEFORE starting the new backend.
-- Save its result column as SQL and execute it in order in the same schema.
-- The generated plan preserves numeric IDs as text and restores existing FKs.
WITH sku_columns AS (
    SELECT TABLE_SCHEMA, TABLE_NAME, COLUMN_NAME, IS_NULLABLE
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND LOWER(COLUMN_NAME) = 'mahh'
      AND LOWER(TABLE_NAME) IN ('hanghoa', 'chitietphieunhap', 'chitietphieuxuat',
                                'tonlo', 'donglayhang', 'dongnhapkho')
), affected_keys AS (
    SELECT DISTINCT k.CONSTRAINT_SCHEMA, k.TABLE_NAME, k.CONSTRAINT_NAME
    FROM information_schema.KEY_COLUMN_USAGE k
    JOIN sku_columns c ON
        (k.TABLE_SCHEMA = c.TABLE_SCHEMA AND k.TABLE_NAME = c.TABLE_NAME AND k.COLUMN_NAME = c.COLUMN_NAME)
        OR (k.REFERENCED_TABLE_SCHEMA = c.TABLE_SCHEMA AND k.REFERENCED_TABLE_NAME = c.TABLE_NAME
            AND k.REFERENCED_COLUMN_NAME = c.COLUMN_NAME)
    WHERE k.REFERENCED_TABLE_NAME IS NOT NULL
), foreign_keys AS (
    SELECT k.TABLE_NAME, k.CONSTRAINT_NAME, k.REFERENCED_TABLE_NAME,
           GROUP_CONCAT(CONCAT('`', k.COLUMN_NAME, '`') ORDER BY k.ORDINAL_POSITION) AS child_cols,
           GROUP_CONCAT(CONCAT('`', k.REFERENCED_COLUMN_NAME, '`') ORDER BY k.ORDINAL_POSITION) AS parent_cols,
           r.UPDATE_RULE, r.DELETE_RULE
    FROM affected_keys a
    JOIN information_schema.KEY_COLUMN_USAGE k USING (CONSTRAINT_SCHEMA, TABLE_NAME, CONSTRAINT_NAME)
    JOIN information_schema.REFERENTIAL_CONSTRAINTS r USING (CONSTRAINT_SCHEMA, TABLE_NAME, CONSTRAINT_NAME)
    GROUP BY k.TABLE_NAME, k.CONSTRAINT_NAME, k.REFERENCED_TABLE_NAME, r.UPDATE_RULE, r.DELETE_RULE
), plan AS (
    SELECT 1 AS stage, CONCAT('ALTER TABLE `', TABLE_NAME, '` DROP FOREIGN KEY `', CONSTRAINT_NAME, '`;') AS ddl
    FROM foreign_keys
    UNION ALL
    SELECT 2, CONCAT('ALTER TABLE `', TABLE_NAME, '` MODIFY `', COLUMN_NAME,
                     '` VARCHAR(128) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin ',
                     IF(IS_NULLABLE = 'YES', 'NULL', 'NOT NULL'), ';')
    FROM sku_columns
    UNION ALL
    SELECT 3, CONCAT('ALTER TABLE `', TABLE_NAME, '` ADD CONSTRAINT `', CONSTRAINT_NAME,
                     '` FOREIGN KEY (', child_cols, ') REFERENCES `', REFERENCED_TABLE_NAME,
                     '` (', parent_cols, ') ON UPDATE ', UPDATE_RULE, ' ON DELETE ', DELETE_RULE, ';')
    FROM foreign_keys
)
SELECT ddl FROM plan ORDER BY stage, ddl;
