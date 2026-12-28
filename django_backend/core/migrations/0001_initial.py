"""Reference initial Django migration matching core/models.py for MySQL 8.0.

Run `python manage.py makemigrations core` and `python manage.py migrate`
against your MySQL database to generate and apply the exact SQL DDL.
"""
from django.db import migrations


class Migration(migrations.Migration):
    initial = True
    dependencies = [
        ("auth", "0012_alter_user_first_name_max_length"),
    ]
    operations = [
        # Placeholder reference header. Because Django generates dialect-specific
        # MySQL DDL (AUTO_INCREMENT, utf8mb4_unicode_ci, FK constraints, indexes),
        # run:
        #   python manage.py makemigrations core
        #   python manage.py migrate
        #   python manage.py sqlmigrate core 0001
    ]
