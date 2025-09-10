#!/usr/bin/env python3
import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.chrome.options import Options

def test_image_loading():
    # Setup Chrome options
    chrome_options = Options()
    chrome_options.add_argument("--headless")
    chrome_options.add_argument("--no-sandbox")
    chrome_options.add_argument("--disable-dev-shm-usage")
    
    driver = webdriver.Chrome(options=chrome_options)
    
    try:
        # Load the website
        driver.get("http://localhost:8000")
        print("✅ Website loaded")
        
        # Wait for merchandise grid to appear and content to load
        WebDriverWait(driver, 15).until(
            EC.presence_of_element_located((By.CLASS_NAME, "merchandise-card"))
        )
        print("✅ Merchandise cards found")
        
        # Wait additional time for images to load
        time.sleep(5)
        
        # Check if loading disappeared
        loading_element = driver.find_element(By.ID, "loading")
        if loading_element.is_displayed():
            print("⚠️  Loading element still visible")
        else:
            print("✅ Loading element hidden")
        
        # Find all merchandise cards
        cards = driver.find_elements(By.CLASS_NAME, "merchandise-card")
        print(f"✅ Found {len(cards)} merchandise cards")
        
        if len(cards) > 0:
            # Check the first card for images
            first_card = cards[0]
            card_image = first_card.find_element(By.CLASS_NAME, "card-image")
            
            # Get the image URL that was converted
            try:
                img_element = card_image.find_element(By.TAG_NAME, "img")
                img_src = img_element.get_attribute('src')
                print(f"✅ Image element found")
                print(f"🔗 Image URL: {img_src}")
                
                # Check if it's using the correct lh3.googleusercontent.com format
                if "lh3.googleusercontent.com" in img_src:
                    print("✅ Using correct lh3.googleusercontent.com format")
                else:
                    print("⚠️  Not using lh3.googleusercontent.com format")
                
                # Check if image loaded successfully
                img_loaded = driver.execute_script("return arguments[0].complete && arguments[0].naturalHeight !== 0", img_element)
                if img_loaded:
                    print("✅ Image loaded successfully with correct dimensions")
                    width = driver.execute_script("return arguments[0].naturalWidth", img_element)
                    height = driver.execute_script("return arguments[0].naturalHeight", img_element)
                    print(f"📐 Image dimensions: {width}x{height}")
                else:
                    print("⚠️  Image failed to load or has zero dimensions")
                    
            except Exception as img_error:
                # Check for no-image div
                try:
                    no_image = card_image.find_element(By.CLASS_NAME, "no-image")
                    print(f"ℹ️  No image placeholder found: {no_image.text}")
                except:
                    print(f"⚠️  Neither image nor placeholder found: {img_error}")
        
        # Take a screenshot for verification
        driver.save_screenshot("/tmp/selenium_lh3_test.png")
        print("✅ Screenshot saved to /tmp/selenium_lh3_test.png")
        
    except Exception as e:
        print(f"❌ Error during testing: {e}")
        import traceback
        traceback.print_exc()
    
    finally:
        driver.quit()

if __name__ == "__main__":
    test_image_loading()