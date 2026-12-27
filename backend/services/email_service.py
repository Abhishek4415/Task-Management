import logging
import resend

from config import (
    RESEND_API_KEY,
    EMAIL_FROM,
    EMAIL_TEST_TO
)

from database import db


logger = logging.getLogger(__name__)

resend.api_key = RESEND_API_KEY


def send_email(user_id: str, subject: str, message: str):
    try:
        if EMAIL_TEST_TO:
            recipient = EMAIL_TEST_TO
            subject = f"[TEST] {subject}"
        else:
            response = db.auth.admin.get_user_by_id(user_id)

            recipient = response.user.email

            if not recipient:
                logger.warning("Notification recipient unavailable")
                return

        resend.Emails.send({
            "from": EMAIL_FROM,
            "to": [recipient],
            "subject": subject,
            "text": message
        })

        logger.info("Notification accepted by email service")

    except Exception as error:
        logger.error(
            "Email notification failed: %s",
            type(error).__name__
        )