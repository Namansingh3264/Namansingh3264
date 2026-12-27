"""Refresh the profile's activity summary and contribution snake with GitHub CLI."""

import json
import re
import subprocess
from collections import Counter
from itertools import groupby
from pathlib import Path


OWNER = "Namansingh3264"
ROOT = Path(__file__).resolve().parents[1]
QUERY = """
query($owner: String!, $after: String) {
  user(login: $owner) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionCount contributionLevel } }
      }
    }
    repositories(first: 50, after: $after, privacy: PUBLIC, isFork: false,
                 ownerAffiliations: [OWNER], orderBy: {field: NAME, direction: ASC}) {
      pageInfo { hasNextPage endCursor }
      nodes { languages(first: 100) { edges { size node { name } } } }
    }
  }
}
"""


def fetch_activity():
    languages = Counter()
    count = 0
    cursor = []
    while True:
        raw = subprocess.check_output([
            "gh", "api", "graphql", "-f", f"query={QUERY}", "-f", f"owner={OWNER}", *cursor
        ])
        user = json.loads(raw)["data"]["user"]
        page = user["repositories"]
        for repo in page["nodes"]:
            count += 1
            for edge in repo["languages"]["edges"]:
                languages[edge["node"]["name"]] += edge["size"]
        if not page["pageInfo"]["hasNextPage"]:
            return user["contributionsCollection"]["contributionCalendar"], count, languages
        cursor = ["-f", "after=" + page["pageInfo"]["endCursor"]]


def contribution_snake(weeks):
    colors = {
        "NONE": "#273548", "FIRST_QUARTILE": "#1d636d", "SECOND_QUARTILE": "#238998",
        "THIRD_QUARTILE": "#3cbabf", "FOURTH_QUARTILE": "#83eee4",
    }
    width = len(weeks) * 14 + 30
    cells = []
    route = ["M 8 61"]
    last_y = 61
    for column, week in enumerate(weeks):
        x = 15 + 14 * column
        active = []
        for day in week["contributionDays"]:
            y = 14 + 14 * day["weekday"]
            fill = colors[day["contributionLevel"]]
            cells.append(f'<rect x="{x}" y="{y}" width="10" height="10" rx="3" fill="{fill}"/>')
            if day["contributionCount"]:
                active.append(y + 5)
        if active:
            if abs(last_y - active[-1]) < abs(last_y - active[0]):
                active.reverse()
            route.append(f"H {x + 5}")
            route.extend(f"V {y}" for y in active)
            last_y = active[-1]
    route.append(f"H {width - 7}")
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="122" viewBox="0 0 {width} 122">
  <title>GitHub contribution calendar for {OWNER}</title>
  <style>
    .snake {{stroke-dasharray:2 102;animation:slither 28s linear infinite}}
    @keyframes slither {{from {{stroke-dashoffset:2}} to {{stroke-dashoffset:-100}}}}
    @media (prefers-reduced-motion:reduce) {{.snake {{display:none}}}}
  </style>
  <rect width="{width}" height="122" rx="12" fill="#10192a"/>
  {chr(10).join(cells)}
  <path class="snake" d="{' '.join(route)}" pathLength="100" fill="none" stroke="#bdaaff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
"""


def main():
    calendar, repos, languages = fetch_activity()
    weeks = calendar["weeks"]
    days = [d for week in weeks for d in week["contributionDays"]]
    runs = [sum(1 for _ in group) for active, group in
            groupby(days, key=lambda day: day["contributionCount"] > 0) if active]
    latest = days if days[-1]["contributionCount"] else days[:-1]
    current = 0
    for day in reversed(latest):
        if not day["contributionCount"]:
            break
        current += 1
    top = " · ".join(f"{name} {size / languages.total():.1%}" for name, size in languages.most_common(5))
    def duration(days):
        return f"{days} day" if days == 1 else f"{days} days"

    summary = (
        f"**{calendar['totalContributions']:,} contributions** · **{repos} public repositories**<br>\n"
        f"Current streak **{duration(current)}** · Longest streak in this calendar **{duration(max(runs, default=0))}**\n\n"
        f"**Top languages by code size** · {top}\n\n"
        f"<sub>Calendar from {days[0]['date']} to {days[-1]['date']}. "
        "Language shares cover owned public repositories, excluding forks.</sub>"
    )
    readme = ROOT / "README.md"
    text, matched = re.subn(
        r"(?<=<!-- activity:start -->).*?(?=<!-- activity:end -->)",
        lambda _: "\n\n" + summary + "\n\n", readme.read_text(encoding="utf-8"), flags=re.S
    )
    if matched != 1:
        raise ValueError("Expected one activity section")
    (ROOT / "assets/contributions.svg").write_text(contribution_snake(weeks), encoding="utf-8", newline="\n")
    readme.write_text(text, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
