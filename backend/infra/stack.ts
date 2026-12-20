import { createHash } from "node:crypto";
import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as apigw from "aws-cdk-lib/aws-apigatewayv2";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import * as logs from "aws-cdk-lib/aws-logs";
import type { Construct } from "constructs";

export type RaenBaseraProps = StackProps & {
  /** The shared volunteer team code. Only its SHA-256 goes into the template. */
  volunteerCode: string;
  /** Your Amplify URL, e.g. https://main.xxxx.amplifyapp.com. Use "*" only while testing. */
  allowedOrigin: string;
};

export class RaenBaseraStack extends Stack {
  constructor(scope: Construct, id: string, props: RaenBaseraProps) {
    super(scope, id, props);

    const shelters = new dynamodb.Table(this, "Shelters", {
      partitionKey: { name: "id", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      removalPolicy: RemovalPolicy.RETAIN, // shelter data comes from official lists; never lose it by accident
    });

    const reports = new dynamodb.Table(this, "Reports", {
      partitionKey: { name: "id", type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      timeToLiveAttribute: "expiresAt", // reports delete themselves after 6 hours
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const fn = new NodejsFunction(this, "Api", {
      entry: "src/handler.ts",
      handler: "handler",
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: Duration.seconds(10),
      logGroup: new logs.LogGroup(this, "ApiLogs", { retention: logs.RetentionDays.TWO_WEEKS, removalPolicy: RemovalPolicy.DESTROY }),
      environment: {
        SHELTERS_TABLE: shelters.tableName,
        REPORTS_TABLE: reports.tableName,
        VOLUNTEER_CODE_SHA256: createHash("sha256").update(props.volunteerCode).digest("hex"),
        ALLOWED_ORIGIN: props.allowedOrigin,
      },
      bundling: { minify: true, target: "node22", externalModules: ["@aws-sdk/*"] },
    });
    shelters.grantReadWriteData(fn);
    reports.grantReadWriteData(fn);

    const api = new apigw.HttpApi(this, "HttpApi", {
      apiName: "raen-basera",
      corsPreflight: {
        allowOrigins: [props.allowedOrigin],
        allowMethods: [apigw.CorsHttpMethod.GET, apigw.CorsHttpMethod.POST, apigw.CorsHttpMethod.OPTIONS],
        allowHeaders: ["content-type", "x-volunteer-code"],
        maxAge: Duration.hours(1),
      },
      createDefaultStage: false,
    });
    const integration = new HttpLambdaIntegration("LambdaIntegration", fn);
    api.addRoutes({ path: "/{proxy+}", methods: [apigw.HttpMethod.ANY], integration });

    // Server-side brake on abuse (anonymous report posting). Tune after real use.
    new apigw.HttpStage(this, "Stage", {
      httpApi: api,
      stageName: "$default",
      autoDeploy: true,
      throttle: { rateLimit: 20, burstLimit: 40 },
    });

    new CfnOutput(this, "ApiUrl", { value: api.apiEndpoint, description: "Set this as VITE_API_URL in Amplify" });
    new CfnOutput(this, "SheltersTable", { value: shelters.tableName });
    new CfnOutput(this, "ReportsTable", { value: reports.tableName });
  }
}
