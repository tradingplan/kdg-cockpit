---
title: "Automatizar Auction Insights com GPT for Sheets"
tags: ["ppc", "automatizar-auction-insights-com-gpt-for-sheets"]
category: "PPC"
favorite: false
---
These are the formulas you would enter into your columns (using the GPT for Sheets and Docs extension) to augment your Auction Insights data with competitor intel:

| Column | Formula |
| --- | --- |
| B | =GPT("What is the business name for this domain?", A3, 0.8, 500, "text-davinci-003") |
| F | =GPT("Are they a direct competitor, indirect competitor or not a competitor with"&A1&"?", A3, 0.8, 500, "text-davinci-003") |
| G | =GPT("Where are they headquartered. Give me just the name of the location", A3, 0.8, 500, "text-davinci-003") |
| H | =GPT("Are they a small, medium or large company?", A3, 0.8, 500, "text-davinci-003") |
