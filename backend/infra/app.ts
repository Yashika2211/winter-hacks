import { App } from "aws-cdk-lib";
import { RaenBaseraStack } from "./stack";

const app = new App();
const volunteerCode = app.node.tryGetContext("volunteerCode") as string | undefined;
if (!volunteerCode || volunteerCode.length < 8) {
  throw new Error('Pass a volunteer team code of at least 8 characters: cdk deploy -c volunteerCode="..." -c allowedOrigin="https://your-amplify-url"');
}

new RaenBaseraStack(app, "RaenBasera", {
  volunteerCode,
  allowedOrigin: (app.node.tryGetContext("allowedOrigin") as string | undefined) ?? "*",
  env: { region: process.env.CDK_DEFAULT_REGION ?? "ap-south-1", account: process.env.CDK_DEFAULT_ACCOUNT },
});
