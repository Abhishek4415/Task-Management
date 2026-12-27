import logging
import resend

from config import RESEND_API_KEY, EMAIL_FROM, EMAIL_TEST_TO
from database import db


logger = logging.getLogger("uvicorn.error")

resend.api_key = RESEND_API_KEY


def send_email(
    sender_id: str,
    receiver_id: str,
    subject: str,
    message: str
):
    try:
        sender = db.auth.admin.get_user_by_id(sender_id).user
        receiver = db.auth.admin.get_user_by_id(receiver_id).user

        if not sender or not sender.email:
            logger.warning("Sender email not found")
            return

        if not receiver or not receiver.email:
            logger.warning("Receiver email not found")
            return

        resend.Emails.send({
            "from": EMAIL_FROM,
            "to": [EMAIL_TEST_TO],
            "reply_to": sender.email,
            "subject": subject,
            "text": message
        })

        logger.info("Email submitted successfully")

    except Exception as error:
        logger.error(
            "Email notification failed: %s",
            type(error).__name__
        )