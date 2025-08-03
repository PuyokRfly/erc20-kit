const { ethers } = require("hardhat");

async function main() {
    console.log("🚀 Deploying ERC20Escrow contract...");

    // Get the deployer account
    const [deployer] = await ethers.getSigners();
    console.log("Deploying with account:", deployer.address);

    // Get account balance
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("Account balance:", ethers.formatEther(balance), "ETH");

    // Set fee address (change this to your desired fee recipient)
    const feeAddress = deployer.address; // Using deployer as fee recipient for demo
    console.log("Fee address:", feeAddress);

    // Deploy the contract
    const ERC20Escrow = await ethers.getContractFactory("ERC20Escrow");
    const escrow = await ERC20Escrow.deploy(feeAddress);

    // Wait for deployment to complete
    await escrow.waitForDeployment();

    const contractAddress = await escrow.getAddress();
    console.log("✅ ERC20Escrow deployed to:", contractAddress);

    // Verify deployment
    const deployedFeeAddress = await escrow.feeAddress();
    const feePercent = await escrow.feePercent();
    const owner = await escrow.owner();

    console.log("\n📋 Contract Details:");
    console.log("Contract Address:", contractAddress);
    console.log("Fee Address:", deployedFeeAddress);
    console.log("Fee Percentage:", feePercent.toString(), "basis points (", (Number(feePercent) / 100).toString(), "%)");
    console.log("Owner:", owner);

    // Save deployment info to file
    const deploymentInfo = {
        network: await ethers.provider.getNetwork(),
        contractAddress: contractAddress,
        feeAddress: deployedFeeAddress,
        feePercent: feePercent.toString(),
        owner: owner,
        deployer: deployer.address,
        deploymentTimestamp: new Date().toISOString(),
        transactionHash: escrow.deploymentTransaction()?.hash
    };

    console.log("\n💾 Deployment completed successfully!");
    console.log("Save this information for your frontend integration:");
    console.log(JSON.stringify(deploymentInfo, null, 2));

    // Optional: Verify on Etherscan (uncomment if using hardhat-verify)
    /*
    if (process.env.ETHERSCAN_API_KEY) {
        console.log("\n🔍 Verifying contract on Etherscan...");
        try {
            await run("verify:verify", {
                address: contractAddress,
                constructorArguments: [feeAddress],
            });
            console.log("✅ Contract verified on Etherscan");
        } catch (error) {
            console.log("❌ Verification failed:", error.message);
        }
    }
    */
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Deployment failed:");
        console.error(error);
        process.exit(1);
    });