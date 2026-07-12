-- Insert sample factory manager (password is "password123" encoded with BCrypt)
INSERT INTO users (id, full_name, email, password_hash, role, factory_id, created_at)
VALUES (
    '550e8400-e29b-41d4-a716-446655440000',
    'Kofi Mensah',
    'manager@factory.com',
    '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
    'FACTORY_MANAGER',
    '550e8400-e29b-41d4-a716-446655440001',
    NOW()
);
