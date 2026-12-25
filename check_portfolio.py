"""Isolated regression tests. No production settings, migrations or external services."""

from unittest.mock import patch
import django
from django.conf import settings

APPS = ["core"]
settings.configure(
    INSTALLED_APPS=["django.contrib.auth", "django.contrib.contenttypes", *APPS],
    DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
    MIGRATION_MODULES={name: None for name in APPS},
    SECRET_KEY="isolated-tests-only",
    USE_TZ=True,
    TIME_ZONE="UTC",
    DEFAULT_AUTO_FIELD="django.db.models.AutoField",
)
django.setup()
from django.test import TestCase, RequestFactory
from django.test.runner import DiscoverRunner
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta

from core import views
from core.models import (
    Assignment,
    BurnoutTest,
    Question,
    AnswerOption,
    UserAnswer,
    Scale,
)


class Questionnaire(TestCase):
    def setUp(self):
        self.user = User.objects.create(username="example")
        test = BurnoutTest.objects.create(title="Example")
        scale = Scale.objects.create(test=test, name="Demo")
        self.q = Question.objects.create(test=test, scale=scale)
        self.other = Question.objects.create(test=test, scale=scale)
        self.one = AnswerOption.objects.create(question=self.q, value=2)
        self.two = AnswerOption.objects.create(question=self.other, value=3)
        self.task = Assignment.objects.create(client=self.user, test=test)

    def post(self, data):
        req = RequestFactory().post("/", data)
        req.user = self.user
        with patch.object(views, "redirect", return_value="done"):
            return views.take_test(req, assignment_id=self.task.pk)

    def test_incomplete(self):
        self.assertEqual(self.post({}).status_code, 400)
        self.task.refresh_from_db()
        self.assertNotEqual(self.task.status, "completed")

    def test_mismatch(self):
        self.assertEqual(
            self.post(
                {f"q_{self.q.pk}": self.two.pk, f"q_{self.other.pk}": self.two.pk}
            ).status_code,
            400,
        )
        self.assertFalse(UserAnswer.objects.exists())

    def test_sum(self):
        self.assertEqual(
            self.post(
                {f"q_{self.q.pk}": self.one.pk, f"q_{self.other.pk}": self.two.pk}
            ),
            "done",
        )
        self.assertEqual(self.task.results.get().score, 5)


if __name__ == "__main__":
    print("Django", django.get_version())
    raise SystemExit(bool(DiscoverRunner(verbosity=1).run_tests(["__main__"])))
