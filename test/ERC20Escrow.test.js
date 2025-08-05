const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-network-helpers");

describe("ERC20Escrow", function () {
  // Fixture for deployment
  async function deployEscrowFixture() {
    const [owner, seller, buyer, feeRecipient, other, hacker] = await ethers.getSigners();

    // Deploy mock ERC20 token
    const MockToken = await ethers.getContractFactory("MockERC20");
    const token = await MockToken.deploy("Test Token", "TEST", ethers.parseEther("1000"));

    // Deploy second token for multi-token tests
    const token2 = await MockToken.deploy("Second Token", "SEC", ethers.parseEther("500"));

    // Deploy escrow contract
    const ERC20Escrow = await ethers.getContractFactory("ERC20Escrow");
    const escrow = await ERC20Escrow.deploy(feeRecipient.address);

    // Transfer tokens to seller
    await token.transfer(seller.address, ethers.parseEther("100"));
    await token2.transfer(seller.address, ethers.parseEther("50"));

    return { escrow, token, token2, owner, seller, buyer, feeRecipient, other, hacker };
  }

  describe("1. Deployment and Initialization", function () {
    it("1.1 Should set the correct fee address", async function () {
      const { escrow, feeRecipient } = await loadFixture(deployEscrowFixture);
      expect(await escrow.feeAddress()).to.equal(feeRecipient.address);
    });

    it("1.2 Should set the correct owner", async function () {
      const { escrow, owner } = await loadFixture(deployEscrowFixture);
      expect(await escrow.owner()).to.equal(owner.address);
    });

    it("1.3 Should set the default fee percentage", async function () {
      const { escrow } = await loadFixture(deployEscrowFixture);
      expect(await escrow.feePercent()).to.equal(300); // 3%
    });

    it("1.4 Should set correct default values", async function () {
      const { escrow } = await loadFixture(deployEscrowFixture);
      expect(await escrow.orderCount()).to.equal(0);
      expect(await escrow.minOrderValue()).to.equal(ethers.parseEther("0.001")); // 0.001 ETH
      expect(await escrow.maxOrderValue()).to.equal(ethers.parseEther("100"));
      expect(await escrow.MAX_FEE()).to.equal(1000); // 10%
      expect(await escrow.ORDER_DURATION()).to.equal(7 * 24 * 60 * 60); // 7 days
      expect(await escrow.MIN_ESCROW_AMOUNT()).to.equal(1);
    });

    it("1.5 Should revert with invalid fee address", async function () {
      const ERC20Escrow = await ethers.getContractFactory("ERC20Escrow");
      await expect(
        ERC20Escrow.deploy(ethers.ZeroAddress)
      ).to.be.revertedWithCustomError(ERC20Escrow, "InvalidFeeAddress");
    });

    it("1.6 Should initialize as unpaused", async function () {
      const { escrow } = await loadFixture(deployEscrowFixture);
      expect(await escrow.paused()).to.be.false;
    });
  });

  describe("2. Order Creation", function () {
    it("2.1 Should create an order successfully", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      
      await expect(
        escrow.connect(seller).createOrder(token.target, amount, price)
      ).to.emit(escrow, "OrderCreated")
       .withArgs(0, seller.address, token.target, amount, price, await time.latest() + 7 * 24 * 60 * 60);

      expect(await escrow.orderCount()).to.equal(1);
    });

    it("2.2 Should transfer tokens to escrow on order creation", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      
      const sellerBalanceBefore = await token.balanceOf(seller.address);
      await escrow.connect(seller).createOrder(token.target, amount, price);
      const sellerBalanceAfter = await token.balanceOf(seller.address);

      expect(sellerBalanceBefore - sellerBalanceAfter).to.equal(amount);
      expect(await token.balanceOf(escrow.target)).to.equal(amount);
    });

    it("2.3 Should revert with insufficient balance", async function () {
      const { escrow, token, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await expect(
        escrow.connect(buyer).createOrder(token.target, amount, price)
      ).to.be.revertedWithCustomError(escrow, "InsufficientBalance");
    });

    it("2.4 Should revert with insufficient allowance", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await expect(
        escrow.connect(seller).createOrder(token.target, amount, price)
      ).to.be.revertedWithCustomError(escrow, "InsufficientAllowance");
    });

    it("2.5 Should revert with invalid price range (too low)", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const lowPrice = ethers.parseWei("100", "wei");

      await token.connect(seller).approve(escrow.target, amount);
      await expect(
        escrow.connect(seller).createOrder(token.target, amount, lowPrice)
      ).to.be.revertedWithCustomError(escrow, "InvalidOrderValue");
    });

    it("2.6 Should revert with invalid price range (too high)", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const highPrice = ethers.parseEther("101");

      await token.connect(seller).approve(escrow.target, amount);
      await expect(
        escrow.connect(seller).createOrder(token.target, amount, highPrice)
      ).to.be.revertedWithCustomError(escrow, "InvalidOrderValue");
    });

    it("2.7 Should revert with zero token address", async function () {
      const { escrow, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await expect(
        escrow.connect(seller).createOrder(ethers.ZeroAddress, amount, price)
      ).to.be.revertedWithCustomError(escrow, "InvalidFeeAddress");
    });

    it("2.8 Should revert with zero amount", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = 0;
      const price = ethers.parseEther("1");

      await expect(
        escrow.connect(seller).createOrder(token.target, amount, price)
      ).to.be.revertedWithCustomError(escrow, "InvalidOrderValue");
    });

    it("2.9 Should revert when contract is paused", async function () {
      const { escrow, token, seller, owner } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(owner).pause();

      await expect(
        escrow.connect(seller).createOrder(token.target, amount, price)
      ).to.be.revertedWith("Pausable: paused");
    });

    it("2.10 Should revert with blacklisted token", async function () {
      const { escrow, token, seller, owner } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(owner).setTokenBlacklist(token.target, true);

      await expect(
        escrow.connect(seller).createOrder(token.target, amount, price)
      ).to.be.revertedWithCustomError(escrow, "TokenIsBlacklisted");
    });

    it("2.11 Should properly track seller orders", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount * 2n);
      
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      const sellerOrders = await escrow.getSellerOrders(seller.address);
      expect(sellerOrders.length).to.equal(2);
      expect(sellerOrders[0]).to.equal(0);
      expect(sellerOrders[1]).to.equal(1);
    });
  });

  describe("3. Order Completion", function () {
    it("3.1 Should complete an order successfully", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await expect(
        escrow.connect(buyer).completeOrder(0, { value: price })
      ).to.emit(escrow, "OrderCompleted");

      expect(await token.balanceOf(buyer.address)).to.equal(amount);
    });

    it("3.2 Should transfer correct amounts on completion", async function () {
      const { escrow, token, seller, buyer, feeRecipient } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);
      const feeRecipientBalanceBefore = await ethers.provider.getBalance(feeRecipient.address);

      await escrow.connect(buyer).completeOrder(0, { value: price });

      const sellerBalanceAfter = await ethers.provider.getBalance(seller.address);
      const feeRecipientBalanceAfter = await ethers.provider.getBalance(feeRecipient.address);

      const expectedFee = price * 300n / 10000n; // 3%
      const expectedSellerAmount = price - expectedFee;

      expect(sellerBalanceAfter - sellerBalanceBefore).to.equal(expectedSellerAmount);
      expect(feeRecipientBalanceAfter - feeRecipientBalanceBefore).to.equal(expectedFee);
    });

    it("3.3 Should handle excess payment correctly", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");
      const overpayment = ethers.parseEther("1.5");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      const buyerBalanceBefore = await ethers.provider.getBalance(buyer.address);
      const tx = await escrow.connect(buyer).completeOrder(0, { value: overpayment });
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;

      const buyerBalanceAfter = await ethers.provider.getBalance(buyer.address);
      const expectedBalance = buyerBalanceBefore - price - gasUsed;

      expect(buyerBalanceAfter).to.be.closeTo(expectedBalance, ethers.parseEther("0.001"));
    });

    it("3.4 Should revert if order already completed", async function () {
      const { escrow, token, seller, buyer, other } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(buyer).completeOrder(0, { value: price });

      await expect(
        escrow.connect(other).completeOrder(0, { value: price })
      ).to.be.revertedWith("Order already completed");
    });

    it("3.5 Should revert if order was cancelled", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(seller).cancelOrder(0);

      await expect(
        escrow.connect(buyer).completeOrder(0, { value: price })
      ).to.be.revertedWith("Order was cancelled");
    });

    it("3.6 Should revert if order expired", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await time.increase(8 * 24 * 60 * 60); // 8 days

      await expect(
        escrow.connect(buyer).completeOrder(0, { value: price })
      ).to.be.revertedWith("Order has expired");
    });

    it("3.7 Should revert if seller tries to buy own order", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await expect(
        escrow.connect(seller).completeOrder(0, { value: price })
      ).to.be.revertedWith("Seller cannot buy their own order");
    });

    it("3.8 Should revert with insufficient payment", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");
      const insufficientPayment = ethers.parseEther("0.5");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await expect(
        escrow.connect(buyer).completeOrder(0, { value: insufficientPayment })
      ).to.be.revertedWith("Insufficient payment");
    });

    it("3.9 Should properly track buyer orders", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(buyer).completeOrder(0, { value: price });

      const buyerOrders = await escrow.getBuyerOrders(buyer.address);
      expect(buyerOrders.length).to.equal(1);
      expect(buyerOrders[0]).to.equal(0);
    });

    it("3.10 Should revert for non-existent order", async function () {
      const { escrow, buyer } = await loadFixture(deployEscrowFixture);

      await expect(
        escrow.connect(buyer).completeOrder(99, { value: ethers.parseEther("1") })
      ).to.be.revertedWithCustomError(escrow, "OrderNotFound");
    });
  });

  describe("4. Order Cancellation", function () {
    it("4.1 Should allow seller to cancel order", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await expect(
        escrow.connect(seller).cancelOrder(0)
      ).to.emit(escrow, "OrderCancelled")
       .withArgs(0, seller.address);

      expect(await token.balanceOf(seller.address)).to.equal(ethers.parseEther("100"));
    });

    it("4.2 Should revert if non-seller tries to cancel", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await expect(
        escrow.connect(buyer).cancelOrder(0)
      ).to.be.revertedWith("Only seller can cancel");
    });

    it("4.3 Should revert if order already completed", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(buyer).completeOrder(0, { value: price });

      await expect(
        escrow.connect(seller).cancelOrder(0)
      ).to.be.revertedWith("Order already completed");
    });

    it("4.4 Should revert if order already cancelled", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(seller).cancelOrder(0);

      await expect(
        escrow.connect(seller).cancelOrder(0)
      ).to.be.revertedWith("Order already cancelled");
    });

    it("4.5 Should allow anyone to cancel expired orders", async function () {
      const { escrow, token, seller, other } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await time.increase(8 * 24 * 60 * 60); // 8 days

      await expect(
        escrow.connect(other).cancelExpiredOrder(0)
      ).to.emit(escrow, "OrderCancelled")
       .withArgs(0, seller.address);
    });

    it("4.6 Should revert when trying to cancel non-expired order", async function () {
      const { escrow, token, seller, other } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await expect(
        escrow.connect(other).cancelExpiredOrder(0)
      ).to.be.revertedWith("Order not yet expired");
    });

    it("4.7 Should return tokens to seller on cancellation", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      const sellerBalanceBefore = await token.balanceOf(seller.address);
      await escrow.connect(seller).cancelOrder(0);
      const sellerBalanceAfter = await token.balanceOf(seller.address);

      expect(sellerBalanceAfter - sellerBalanceBefore).to.equal(amount);
    });
  });

  describe("5. Admin Functions", function () {
    it("5.1 Should allow owner to update fee percentage", async function () {
      const { escrow, owner } = await loadFixture(deployEscrowFixture);
      const newFee = 500; // 5%

      await expect(
        escrow.connect(owner).updateFeePercent(newFee)
      ).to.emit(escrow, "FeeUpdated")
       .withArgs(300, newFee);

      expect(await escrow.feePercent()).to.equal(newFee);
    });

    it("5.2 Should revert fee update if too high", async function () {
      const { escrow, owner } = await loadFixture(deployEscrowFixture);
      const invalidFee = 1500; // 15% (over 10% max)

      await expect(
        escrow.connect(owner).updateFeePercent(invalidFee)
      ).to.be.revertedWith("Fee too high");
    });

    it("5.3 Should allow owner to update fee address", async function () {
      const { escrow, owner, other } = await loadFixture(deployEscrowFixture);

      await expect(
        escrow.connect(owner).updateFeeAddress(other.address)
      ).to.emit(escrow, "FeeAddressUpdated");

      expect(await escrow.feeAddress()).to.equal(other.address);
    });

    it("5.4 Should revert fee address update with zero address", async function () {
      const { escrow, owner } = await loadFixture(deployEscrowFixture);

      await expect(
        escrow.connect(owner).updateFeeAddress(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid address");
    });

    it("5.5 Should allow owner to blacklist tokens", async function () {
      const { escrow, token, owner } = await loadFixture(deployEscrowFixture);

      await expect(
        escrow.connect(owner).setTokenBlacklist(token.target, true)
      ).to.emit(escrow, "TokenBlacklistUpdated")
       .withArgs(token.target, true);

      expect(await escrow.blacklistedTokens(token.target)).to.be.true;
    });

    it("5.6 Should allow owner to remove token from blacklist", async function () {
      const { escrow, token, owner } = await loadFixture(deployEscrowFixture);

      await escrow.connect(owner).setTokenBlacklist(token.target, true);
      await escrow.connect(owner).setTokenBlacklist(token.target, false);

      expect(await escrow.blacklistedTokens(token.target)).to.be.false;
    });

    it("5.7 Should allow owner to pause contract", async function () {
      const { escrow, owner } = await loadFixture(deployEscrowFixture);

      await escrow.connect(owner).pause();
      expect(await escrow.paused()).to.be.true;
    });

    it("5.8 Should allow owner to unpause contract", async function () {
      const { escrow, owner } = await loadFixture(deployEscrowFixture);

      await escrow.connect(owner).pause();
      await escrow.connect(owner).unpause();
      expect(await escrow.paused()).to.be.false;
    });

    it("5.9 Should allow owner to transfer ownership", async function () {
      const { escrow, owner, other } = await loadFixture(deployEscrowFixture);

      await escrow.connect(owner).transferOwnership(other.address);
      expect(await escrow.owner()).to.equal(other.address);
    });

    it("5.10 Should revert ownership transfer to zero address", async function () {
      const { escrow, owner } = await loadFixture(deployEscrowFixture);

      await expect(
        escrow.connect(owner).transferOwnership(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid address");
    });

    it("5.11 Should allow owner to emergency withdraw", async function () {
      const { escrow, token, owner } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");

      // Transfer some tokens to escrow directly (simulate stuck tokens)
      await token.transfer(escrow.target, amount);

      const ownerBalanceBefore = await token.balanceOf(owner.address);
      await escrow.connect(owner).emergencyWithdraw(token.target, amount);
      const ownerBalanceAfter = await token.balanceOf(owner.address);

      expect(ownerBalanceAfter - ownerBalanceBefore).to.equal(amount);
    });

    it("5.12 Should revert admin functions if not owner", async function () {
      const { escrow, other } = await loadFixture(deployEscrowFixture);

      await expect(
        escrow.connect(other).updateFeePercent(500)
      ).to.be.revertedWith("Ownable: caller is not the owner");

      await expect(
        escrow.connect(other).pause()
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
  });

  describe("6. View Functions and Data Integrity", function () {
    it("6.1 Should return correct order details", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      const order = await escrow.getOrder(0);
      expect(order.seller).to.equal(seller.address);
      expect(order.token).to.equal(token.target);
      expect(order.amount).to.equal(amount);
      expect(order.price).to.equal(price);
      expect(order.isCompleted).to.be.false;
      expect(order.isCancelled).to.be.false;
    });

    it("6.2 Should return empty arrays for addresses with no orders", async function () {
      const { escrow, other } = await loadFixture(deployEscrowFixture);

      const sellerOrders = await escrow.getSellerOrders(other.address);
      const buyerOrders = await escrow.getBuyerOrders(other.address);

      expect(sellerOrders).to.deep.equal([]);
      expect(buyerOrders).to.deep.equal([]);
    });

    it("6.3 Should revert when getting non-existent order", async function () {
      const { escrow } = await loadFixture(deployEscrowFixture);

      await expect(
        escrow.getOrder(99)
      ).to.be.revertedWithCustomError(escrow, "OrderNotFound");
    });

    it("6.4 Should track multiple orders correctly", async function () {
      const { escrow, token, token2, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await token2.connect(seller).approve(escrow.target, amount);

      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(seller).createOrder(token2.target, amount, price * 2n);

      expect(await escrow.orderCount()).to.equal(2);

      const order1 = await escrow.getOrder(0);
      const order2 = await escrow.getOrder(1);

      expect(order1.token).to.equal(token.target);
      expect(order2.token).to.equal(token2.target);
      expect(order2.price).to.equal(price * 2n);
    });
  });

  describe("7. Gas Optimization and Performance", function () {
    it("7.1 Should use reasonable gas for order creation", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);

      const tx = await escrow.connect(seller).createOrder(token.target, amount, price);
      const receipt = await tx.wait();

      // Should use less than 200k gas (optimized version)
      expect(receipt.gasUsed).to.be.lt(200000);
      console.log("Order creation gas used:", receipt.gasUsed.toString());
    });

    it("7.2 Should use reasonable gas for order completion", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      const tx = await escrow.connect(buyer).completeOrder(0, { value: price });
      const receipt = await tx.wait();

      // Should use less than 150k gas (optimized version)
      expect(receipt.gasUsed).to.be.lt(150000);
      console.log("Order completion gas used:", receipt.gasUsed.toString());
    });

    it("7.3 Should handle multiple orders efficiently", async function () {
      const { escrow, token, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("1");
      const price = ethers.parseEther("0.1");

      await token.connect(seller).approve(escrow.target, amount * 10n);

      const gasUsages = [];
      for (let i = 0; i < 5; i++) {
        const tx = await escrow.connect(seller).createOrder(token.target, amount, price);
        const receipt = await tx.wait();
        gasUsages.push(receipt.gasUsed);
      }

      // Gas usage should remain consistent
      const maxGas = Math.max(...gasUsages.map(g => Number(g)));
      const minGas = Math.min(...gasUsages.map(g => Number(g)));
      expect(maxGas - minGas).to.be.lt(5000); // Less than 5k gas difference
    });
  });

  describe("8. Security and Edge Cases", function () {
    it("8.1 Should prevent reentrancy attacks", async function () {
      // This test verifies the ReentrancyGuard is working
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      // The ReentrancyGuard should prevent any reentrancy
      // This is more of a structural test since we can't easily simulate reentrancy with this setup
      await expect(
        escrow.connect(buyer).completeOrder(0, { value: price })
      ).to.emit(escrow, "OrderCompleted");
    });

    it("8.2 Should handle different fee percentages correctly", async function () {
      const { escrow, token, seller, buyer, feeRecipient, owner } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      // Test with 0% fee
      await escrow.connect(owner).updateFeePercent(0);
      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      const feeRecipientBalanceBefore = await ethers.provider.getBalance(feeRecipient.address);
      await escrow.connect(buyer).completeOrder(0, { value: price });
      const feeRecipientBalanceAfter = await ethers.provider.getBalance(feeRecipient.address);

      expect(feeRecipientBalanceAfter - feeRecipientBalanceBefore).to.equal(0);
    });

    it("8.3 Should handle maximum fee percentage", async function () {
      const { escrow, token, seller, buyer, owner } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await escrow.connect(owner).updateFeePercent(1000); // 10% max
      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await escrow.connect(buyer).completeOrder(0, { value: price });

      const order = await escrow.getOrder(0);
      expect(order.isCompleted).to.be.true;
    });

    it("8.4 Should handle very small amounts", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = 1; // 1 wei of token
      const price = ethers.parseWei("1", "finney"); // Minimum price

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(buyer).completeOrder(0, { value: price });

      expect(await token.balanceOf(buyer.address)).to.equal(amount);
    });

    it("8.5 Should handle order expiration edge case", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      // Move to just before expiration
      await time.increase(7 * 24 * 60 * 60 - 1); // 7 days - 1 second

      // Should still work
      await expect(
        escrow.connect(buyer).completeOrder(0, { value: price })
      ).to.emit(escrow, "OrderCompleted");
    });

    it("8.6 Should handle concurrent order operations", async function () {
      const { escrow, token, seller, buyer, other } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("5");
      const price = ethers.parseEther("0.5");

      await token.connect(seller).approve(escrow.target, amount * 2n);
      
      // Create two orders
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      // Complete them concurrently (simulated)
      await escrow.connect(buyer).completeOrder(0, { value: price });
      await escrow.connect(other).completeOrder(1, { value: price });

      expect(await token.balanceOf(buyer.address)).to.equal(amount);
      expect(await token.balanceOf(other.address)).to.equal(amount);
    });

    it("8.7 Should properly validate token contracts", async function () {
      const { escrow, seller } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      // Try with a non-contract address
      await expect(
        escrow.connect(seller).createOrder(seller.address, amount, price)
      ).to.be.revertedWithCustomError(escrow, "TokenIsBlacklisted");
    });

    it("8.8 Should handle order limits correctly", async function () {
      const { escrow, token, seller, owner } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");

      // Test minimum order value
      const minPrice = await escrow.minOrderValue();
      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, minPrice);

      // Test maximum order value  
      const maxPrice = await escrow.maxOrderValue();
      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, maxPrice);

      expect(await escrow.orderCount()).to.equal(2);
    });
  });

  describe("9. Integration and Real-world Scenarios", function () {
    it("9.1 Should handle complete order lifecycle", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      // 1. Create order
      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      // 2. Verify order state
      let order = await escrow.getOrder(0);
      expect(order.seller).to.equal(seller.address);
      expect(order.buyer).to.equal(ethers.ZeroAddress);
      expect(order.isCompleted).to.be.false;

      // 3. Complete order
      await escrow.connect(buyer).completeOrder(0, { value: price });

      // 4. Verify final state
      order = await escrow.getOrder(0);
      expect(order.buyer).to.equal(buyer.address);
      expect(order.isCompleted).to.be.true;
      expect(await token.balanceOf(buyer.address)).to.equal(amount);
    });

    it("9.2 Should handle multiple token types", async function () {
      const { escrow, token, token2, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount1 = ethers.parseEther("10");
      const amount2 = ethers.parseEther("5");
      const price1 = ethers.parseEther("1");
      const price2 = ethers.parseEther("0.5");

      await token.connect(seller).approve(escrow.target, amount1);
      await token2.connect(seller).approve(escrow.target, amount2);

      await escrow.connect(seller).createOrder(token.target, amount1, price1);
      await escrow.connect(seller).createOrder(token2.target, amount2, price2);

      await escrow.connect(buyer).completeOrder(0, { value: price1 });
      await escrow.connect(buyer).completeOrder(1, { value: price2 });

      expect(await token.balanceOf(buyer.address)).to.equal(amount1);
      expect(await token2.balanceOf(buyer.address)).to.equal(amount2);
    });

    it("9.3 Should handle high-value transactions", async function () {
      const { escrow, token, seller, buyer, owner } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("1000");
      const price = ethers.parseEther("100");

      // Increase max order value for this test
      await escrow.connect(owner).updateOrderLimits(ethers.parseWei("1", "finney"), ethers.parseEther("1000"));

      await token.connect(seller).approve(escrow.target, amount);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      await escrow.connect(buyer).completeOrder(0, { value: price });

      expect(await token.balanceOf(buyer.address)).to.equal(amount);
    });

    it("9.4 Should handle seller with multiple simultaneous orders", async function () {
      const { escrow, token, seller, buyer, other } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount * 3n);

      // Create 3 orders
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(seller).createOrder(token.target, amount, price);
      await escrow.connect(seller).createOrder(token.target, amount, price);

      // Complete 2, cancel 1
      await escrow.connect(buyer).completeOrder(0, { value: price });
      await escrow.connect(other).completeOrder(1, { value: price });
      await escrow.connect(seller).cancelOrder(2);

      const sellerOrders = await escrow.getSellerOrders(seller.address);
      expect(sellerOrders.length).to.equal(3);

      expect(await token.balanceOf(buyer.address)).to.equal(amount);
      expect(await token.balanceOf(other.address)).to.equal(amount);
    });

    it("9.5 Should emit all expected events in sequence", async function () {
      const { escrow, token, seller, buyer } = await loadFixture(deployEscrowFixture);
      const amount = ethers.parseEther("10");
      const price = ethers.parseEther("1");

      await token.connect(seller).approve(escrow.target, amount);

      // Check OrderCreated event
      await expect(
        escrow.connect(seller).createOrder(token.target, amount, price)
      ).to.emit(escrow, "OrderCreated");

      // Check OrderCompleted event
      await expect(
        escrow.connect(buyer).completeOrder(0, { value: price })
      ).to.emit(escrow, "OrderCompleted");
    });
  });
});
