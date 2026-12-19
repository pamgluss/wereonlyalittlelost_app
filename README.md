# We're Only a Little Lost - App

This is a learning app for me to play with Android development and actually program again.

It also makes it easier for me to maintain my Hugo blog https://github.com/pamgluss/wereonlyalittlelost_blog at wereonlyalittlelost.com!

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

This project uses [file-based routing](https://docs.expo.dev/router/introduction).

### Developing

Lint, I also have the Prettier VSCode extension installed to fix issues on save.

`npx expo lint` and `npx expo lint --fix`

Run Jest tests:

`npm run test`

### Building

The app is only configured for my Android phone and not for distribution on the app store.

Build with Expo and eas-cli:
`npx eas-cli@latest build --platform android --profile preview`

### Debugging

For a preview build on a phone.

Enable USB debugging on the phone itself, plug it into your laptop.

```
brew install android-platform-tools
abd devices

## Expected output
List of devices attached
H*********      device

adb logcat -d -b crash
adb logcat -d -s ReactNativeJS AndroidRuntime
```

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)
