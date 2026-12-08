"""Unit tests for the pure parts of scripts/: frontmatter parsing, the
skill-count rewrite, the changelog grouping and the regen_all list.

The --check jobs in CI only prove the committed output matches today's
input; these pin the behaviour that produces it.
Run: python -m unittest discover -s tests -p "test_*.py"
"""
import datetime
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS))

import export_agents_claude  # noqa: E402
import generate_changelog  # noqa: E402
import lib_agents  # noqa: E402
import lib_skills  # noqa: E402
import regen_all  # noqa: E402
import sync_metadata  # noqa: E402
import validate_skills  # noqa: E402


class ParseSkillMd(unittest.TestCase):
    def parse(self, text: str) -> lib_skills.Skill:
        with tempfile.TemporaryDirectory() as d:
            md = Path(d) / "demo" / "SKILL.md"
            md.parent.mkdir()
            md.write_bytes(text.encode("utf-8"))
            return lib_skills._parse_skill_md(md)

    def test_folded_block_description_is_joined(self):
        s = self.parse("---\nname: demo\ndescription: >-\n  first line\n  second line\n---\nbody\n")
        self.assertEqual((s.name, s.description), ("demo", "first line second line"))

    def test_inline_description(self):
        self.assertEqual(self.parse("---\nname: demo\ndescription: one line\n---\n").description, "one line")

    def test_crlf_frontmatter_parses_like_lf(self):
        s = self.parse("---\r\nname: demo\r\ndescription: one line\r\n---\r\n")
        self.assertEqual((s.name, s.description), ("demo", "one line"))

    def test_missing_name_falls_back_to_folder(self):
        self.assertEqual(self.parse("---\ndescription: x\n---\n").name, "demo")

    def test_no_frontmatter_raises(self):
        with self.assertRaises(ValueError):
            self.parse("# just a heading\n")

    def test_every_real_skill_parses_with_a_description(self):
        skills = lib_skills.load_skills()
        self.assertTrue(skills)
        for s in skills:
            self.assertEqual(s.name, s.dir.name)
            self.assertTrue(s.description, s.name)


class SyncMetadataRewrite(unittest.TestCase):
    PATTERN = re.compile(r"all (\d+) skills")

    def rewrite(self, text):
        return sync_metadata.rewrite(Path("README.md"), text, self.PATTERN,
                                     lambda skills, agents: f"all {skills} skills", 40, 7)

    def test_rewrites_every_match(self):
        self.assertEqual(self.rewrite("all 3 skills; again all 33 skills"), "all 40 skills; again all 40 skills")

    def test_missing_phrase_raises_instead_of_silently_passing(self):
        with mock.patch.object(sync_metadata, "REPO_ROOT", Path(".").resolve()):
            with self.assertRaises(ValueError):
                self.rewrite("no count here")

    def test_every_target_phrase_exists_today(self):
        for path, pattern, _ in sync_metadata.TARGETS:
            self.assertRegex(path.read_text(encoding="utf-8"), pattern, path.name)


class ChangelogSections(unittest.TestCase):
    def body(self, commits):
        with mock.patch.object(generate_changelog, "commits", return_value=commits):
            return generate_changelog.section_body("a..b")

    def test_groups_by_type_in_section_order_and_skips_non_conventional(self):
        out = self.body([("aaa", "fix(x): later"), ("bbb", "feat: first"), ("ccc", "Merge branch y")])
        self.assertLess(out.index("### Features"), out.index("### Fixes"))
        self.assertIn("**x:** later", out)
        self.assertNotIn("Merge branch", out)

    def test_breaking_change_is_listed_first(self):
        out = self.body([("aaa", "feat(api)!: drop v1")])
        self.assertTrue(out.startswith("### Breaking changes"))

    def test_non_ascii_subject_survives(self):
        self.assertIn("run 7 — fires", self.body([("aaa", "test: run 7 — fires")]))

    def test_empty_range(self):
        self.assertEqual(self.body([]), "_No conventional commits in this range._")


class ReviewDates(unittest.TestCase):
    def check(self, metadata_lines, today=datetime.date(2026, 10, 27)):
        with tempfile.TemporaryDirectory() as d:
            md = Path(d) / "demo" / "SKILL.md"
            md.parent.mkdir()
            lines = ["---", "name: demo", "description: x", *metadata_lines, "---", "body", ""]
            md.write_text("\n".join(lines), encoding="utf-8")
            errors, warnings = [], []
            with mock.patch.object(validate_skills, "SKILLS_DIR", Path(d)):
                validate_skills.check_review_dates(errors, warnings, today)
            return errors, warnings

    @staticmethod
    def reviewed(date):
        return ["metadata:", f'  last_reviewed: "{date}"']

    def test_recent_date_passes(self):
        self.assertEqual(self.check(self.reviewed("2026-10-01")), ([], []))

    def test_old_date_warns_but_does_not_fail(self):
        errors, warnings = self.check(self.reviewed("2026-06-01"))
        self.assertEqual((len(errors), len(warnings)), (0, 1))

    def test_missing_invalid_and_future_dates_fail(self):
        for lines in ([], self.reviewed("2026-02-30"), self.reviewed("2027-01-01")):
            self.assertEqual(len(self.check(lines)[0]), 1, lines)

    def test_other_metadata_keys_before_it_are_fine(self):
        lines = ["metadata:", "  author: x", '  last_reviewed: "2026-10-01"']
        self.assertEqual(self.check(lines), ([], []))


class HostCompat(unittest.TestCase):
    FENCE = "`" * 3

    def check(self, text):
        with tempfile.TemporaryDirectory() as d:
            md = Path(d) / "demo" / "SKILL.md"
            md.parent.mkdir()
            md.write_text(text, encoding="utf-8")
            errors = []
            validate_skills.check_host_compat(errors, [Path(d)])
            return errors

    def shell(self, body, lang="bash"):
        return f"# s\n\n{self.FENCE}{lang}\n{body}\n{self.FENCE}\n"

    def test_claude_only_token_in_shell_fence_fails(self):
        for token in ("${CLAUDE_SKILL_DIR}", "$CLAUDE_PROJECT_DIR", "${CLAUDE_PLUGIN_ROOT}",
                      "${CLAUDE_SESSION_ID}", "$ARGUMENTS"):
            errors = self.check(self.shell(f"ls {token}/x"))
            self.assertEqual(len(errors), 1, token)
            self.assertIn(":4:", errors[0])

    def test_token_in_prose_or_non_shell_fence_passes(self):
        text = "Use ${CLAUDE_SKILL_DIR} here.\n\n" + self.shell("ls ${CLAUDE_SKILL_DIR}", "text")
        self.assertEqual(self.check(text), [])

    def test_token_after_the_fence_closes_passes(self):
        text = self.shell("echo ok", "sh") + "\n$ARGUMENTS\n"
        self.assertEqual(self.check(text), [])

    def test_marker_exempts_the_line(self):
        self.assertEqual(self.check(self.shell("ls ${CLAUDE_SKILL_DIR}  # claude-only-ok")), [])

    def test_other_shell_languages_are_checked(self):
        self.assertEqual(len(self.check(self.shell("echo $ARGUMENTS", "zsh"))), 1)
        self.assertEqual(len(self.check(self.shell("cd ${CLAUDE_PROJECT_DIR}", "powershell"))), 1)
        self.assertEqual(len(self.check("~~~sh\necho $ARGUMENTS\n~~~\n")), 1)

    def test_longer_names_are_not_false_positives(self):
        self.assertEqual(self.check(self.shell("echo $ARGUMENTS_FILE ${CLAUDE_SKILL_DIRS}")), [])

    def test_missing_export_dir_fails(self):
        errors = []
        validate_skills.check_host_compat(errors, [Path("/nonexistent-dir-xyz")])
        self.assertEqual(len(errors), 1)
        self.assertIn("missing or holds no", errors[0])

    def test_empty_export_dir_fails(self):
        with tempfile.TemporaryDirectory() as d:
            errors = []
            validate_skills.check_host_compat(errors, [Path(d)])
        self.assertEqual(len(errors), 1)

    def test_console_cmd_shellscript_and_untagged_fences_are_checked(self):
        for lang in ("console", "bat", "cmd", "shellscript", ""):
            self.assertEqual(len(self.check(self.shell("run $ARGUMENTS", lang))), 1, lang)

    def test_longer_fence_closes_only_on_equal_or_longer_marker(self):
        four = "`" * 4
        # A 3-backtick line inside a 4-backtick shell fence is content, so the
        # token after it is still inside the fence.
        text = f"{four}bash\n{self.FENCE}\necho $ARGUMENTS\n{four}\n"
        self.assertEqual(len(self.check(text)), 1)
        # A closing line carrying text does not close the fence.
        text = f"{self.FENCE}bash\n{self.FENCE}x\necho $ARGUMENTS\n{self.FENCE}\n"
        self.assertEqual(len(self.check(text)), 1)

    def test_shell_fence_nested_in_text_fence_is_not_scanned(self):
        four = "`" * 4
        text = f"{four}text\n{self.FENCE}bash\necho $ARGUMENTS\n{self.FENCE}\n{four}\n"
        self.assertEqual(self.check(text), [])

    def test_unclosed_fence_runs_to_end_of_file(self):
        self.assertEqual(len(self.check(f"{self.FENCE}bash\necho ok\necho $ARGUMENTS\n")), 1)

    def test_crlf_files_are_scanned(self):
        text = f"{self.FENCE}bash\r\necho $ARGUMENTS\r\n{self.FENCE}\r\n"
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "a.md").write_bytes(text.encode("utf-8"))
            errors = []
            validate_skills.check_host_compat(errors, [Path(d)])
        self.assertEqual(len(errors), 1)

    def test_mdc_files_are_scanned(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "rule.mdc").write_text(self.shell("echo ${CLAUDE_SKILL_DIR}"), encoding="utf-8")
            errors = []
            validate_skills.check_host_compat(errors, [Path(d)])
        self.assertEqual(len(errors), 1)

    def test_positional_parameters_are_not_flagged(self):
        self.assertEqual(self.check(self.shell("log() { echo $1 $0; }")), [])

    def test_real_exports_are_clean(self):
        errors = []
        validate_skills.check_host_compat(errors)
        self.assertEqual(errors, [])


class ClaudeAgentFrontmatter(unittest.TestCase):
    def test_description_is_a_quoted_yaml_string(self):
        # Unquoted, a ": " inside a description is invalid YAML: Claude Code
        # tolerates it, claude.ai rejects the whole plugin. A JSON string is
        # also a YAML double-quoted scalar.
        profiles = lib_agents.load_profiles()
        for agent in lib_agents.load_agents():
            text = export_agents_claude.agent_md_content(agent, profiles)
            value = re.search(r"^description: (.*)$", text, re.MULTILINE).group(1)
            self.assertTrue(value.startswith('"'), agent.name)
            self.assertEqual(json.loads(value), agent.description, agent.name)


class MarketplaceSource(unittest.TestCase):
    def test_relative_sources_start_with_dot_slash(self):
        # Claude Code accepts "."; claude.ai reads it as an external source
        # and rejects the plugin.
        path = SCRIPTS.parent / ".claude-plugin" / "marketplace.json"
        for plugin in json.loads(path.read_text(encoding="utf-8"))["plugins"]:
            self.assertTrue(plugin["source"].startswith("./"), plugin["name"])


class RegenAllList(unittest.TestCase):
    def test_every_listed_generator_exists_and_has_check(self):
        for name in regen_all.GENERATORS:
            src = (SCRIPTS / f"{name}.py").read_text(encoding="utf-8")
            self.assertIn("--check", src, name)

    def test_every_script_with_check_is_listed(self):
        # A new export_*.py with --check that is not in GENERATORS would
        # silently drop out of CI and the pre-commit hook.
        with_check = {p.stem for p in SCRIPTS.glob("*.py")
                      if '"--check"' in p.read_text(encoding="utf-8") and p.stem != "regen_all"}
        not_generators = {"validate_skills", "release", "measure_context"}
        self.assertEqual(with_check - not_generators, set(regen_all.GENERATORS))


if __name__ == "__main__":
    unittest.main()
