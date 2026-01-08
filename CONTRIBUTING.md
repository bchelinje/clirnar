# Contributing to clirnar

Thank you for your interest in contributing to clirnar!

## Getting Started

1. Fork the repository
2. Clone your fork
3. Create a feature branch
4. Make your changes
5. Submit a pull request

## Development Setup

See [docs/SETUP.md](docs/SETUP.md) for detailed setup instructions.

## Code Style

### Flutter/Dart
- Follow [Effective Dart](https://dart.dev/guides/language/effective-dart)
- Use `flutter analyze` to check for issues
- Format code with `dart format`

### TypeScript
- Follow the ESLint configuration in `.eslintrc.js`
- Use 2 spaces for indentation
- Maximum line length: 100 characters

## Commit Messages

Use conventional commits format:

```
type(scope): subject

body

footer
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes
- `refactor`: Code refactoring
- `test`: Test changes
- `chore`: Build/config changes

**Example:**
```
feat(client): add job filtering

- Add filter by job type
- Add filter by price range
- Add sort options

Closes #123
```

## Pull Request Process

1. Update documentation if needed
2. Add tests for new features
3. Ensure all tests pass
4. Update CHANGELOG.md
5. Request review from maintainers

## Testing

```bash
# Flutter tests
cd flutter_app
flutter test

# Cloud Functions tests
cd firebase/functions
npm test
```

## Code Review

- All PRs require at least one approval
- Address all review comments
- Keep PRs focused and small
- Update your branch with main before merging

## Reporting Bugs

Use GitHub Issues with the following information:

- Clear title
- Steps to reproduce
- Expected behavior
- Actual behavior
- Screenshots if applicable
- Environment details

## Feature Requests

Submit feature requests via GitHub Issues:

- Clear description
- Use case
- Proposed solution
- Alternative solutions

## Questions

For questions:
- Check existing documentation
- Search GitHub Issues
- Ask in GitHub Discussions

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
