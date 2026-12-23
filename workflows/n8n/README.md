# n8n starter workflow

Import `cgn-job-loop.json` in n8n, then configure the CGN AI Center base URL and
webhook secret in n8n credentials/environment variables. Do not put credentials
in exported workflow JSON.

The template receives an AI Center job, forwards it to a configured worker
webhook, and expects that worker to post a signed callback to the AI Center.
Add a LINE notification node after the callback only if LINE notifications are
enabled in the API environment.
