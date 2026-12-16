import mongoose from "mongoose";

function connectionHint(error: unknown): string {
  if (!(error instanceof Error)) return "Check the Atlas cluster and local configuration.";

  const code = "code" in error ? error.code : undefined;
  const syscall = "syscall" in error ? error.syscall : undefined;
  if (code === 18 || code === 8000 || /authentication failed|bad auth/i.test(error.message)) {
    return "Atlas rejected authentication. Check the database user's credentials and URL-encode special characters in the password.";
  }
  if (syscall === "querySrv" || syscall === "queryTxt" || code === "ENOTFOUND" || code === "EAI_AGAIN") {
    return "DNS lookup failed. Check that the Atlas cluster is active and that your network resolves Atlas SRV records.";
  }
  if (error.name === "MongoParseError" || error.name === "MongoInvalidArgumentError") {
    return "The connection settings are invalid. Check the Atlas driver URI and the database name in .env.";
  }
  if (error.name === "MongooseServerSelectionError" || error.name === "MongoServerSelectionError") {
    return "No database server was reachable. Check the cluster status, your current public IP in Atlas Network Access, and outbound access to port 27017.";
  }
  return "Check the Atlas cluster and local configuration.";
}

const connectDB = async (): Promise<void> => {
  const mongoURL = process.env.MONGO_URL;
  const databaseName = process.env.MONGO_DB_NAME;

  if (!mongoURL || !databaseName) {
    console.error("MongoDB configuration is incomplete. Set MONGO_URL and MONGO_DB_NAME in .env.");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoURL, {
      dbName: databaseName,
    });
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection failed.", connectionHint(error));
    process.exit(1);
  }
};

export default connectDB;
