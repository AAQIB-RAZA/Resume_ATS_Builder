from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='cv',
            name='is_uploaded',
            field=models.BooleanField(default=False, null=False, blank=False),
            preserve_default=True,
        ),
    ]
