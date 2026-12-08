from django.db import migrations

# The original UploadThing videos were 4K masters (59–191 MB each), autoplaying
# on page load. These are 1080p web encodes (8–31 MB, faststart) on Vercel Blob,
# each with a same-named .jpg poster frame. Only rows still pointing at the
# original URL are changed, so any later admin edits are left alone.
BASE = "https://tmuiqpanxdyp1aa8.public.blob.vercel-storage.com/videos/nm-decatur/"
UT = "https://utfs.io/f/MkM3QItNUrLc"

CAMPAIGN = {UT + "VmJrHlDgAITpo1MeDKlZtWmGYdhnfJXQHyV3": BASE + "intro.mp4"}
BRANCHES = {
    UT + "ZNRwTmqy4Ule602jTOXrd3owLNgsQpW57f8D": BASE + "career-changers.mp4",
    UT + "Spp32oxK1PHxi5JZjMafvAhDpu8k2c9CFTty": BASE + "interns-early-talent.mp4",
    UT + "spIzU3l2O7z5R3vJiyTE9Sqm6UKkVCMYnedI": BASE + "experienced-advisors.mp4",
    UT + "kZlhRWxWNgMSAqGHIRdfPm4yhn7LitFxzUcv": BASE + "financial-guidance.mp4",
}


def forwards(apps, schema_editor):
    Campaign = apps.get_model("api", "Campaign")
    Branch = apps.get_model("api", "Branch")
    for old, new in CAMPAIGN.items():
        Campaign.objects.filter(intro_video_url=old).update(intro_video_url=new)
    for old, new in BRANCHES.items():
        Branch.objects.filter(video_url=old).update(video_url=new)


def backwards(apps, schema_editor):
    Campaign = apps.get_model("api", "Campaign")
    Branch = apps.get_model("api", "Branch")
    for old, new in CAMPAIGN.items():
        Campaign.objects.filter(intro_video_url=new).update(intro_video_url=old)
    for old, new in BRANCHES.items():
        Branch.objects.filter(video_url=new).update(video_url=old)


class Migration(migrations.Migration):
    dependencies = [("api", "0009_alter_campaign_is_active")]
    operations = [migrations.RunPython(forwards, backwards)]
